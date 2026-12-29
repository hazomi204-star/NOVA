import { DurableObject } from "cloudflare:workers";

const CHUNK_SIZE = 4 * 1024 * 1024;
const MAX_FILE_BYTES = 900 * 1024 * 1024;
const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { ...JSON_HEADERS, ...headers } });
}

function safeName(value) {
  const name = String(value || "file").replaceAll("/", "_").replaceAll("\\", "_").replace(/[\u0000-\u001f\u007f]/g, "_").trim();
  return name.slice(0, 180) || "file";
}

function originAllowed(origin, env) {
  if (!origin) return true;
  const allowed = String(env.ALLOWED_ORIGINS || "").split(",").map(x => x.trim()).filter(Boolean);
  return allowed.includes(origin);
}

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin") || "";
  if (!originAllowed(origin, env)) return {};
  return {
    ...(origin ? { "access-control-allow-origin": origin, "vary": "Origin" } : {}),
    "access-control-allow-methods": "GET,POST,PUT,DELETE,OPTIONS",
    "access-control-allow-headers": "Authorization,Content-Type,Content-Range",
    "access-control-max-age": "86400"
  };
}

function error(message, status, request, env, code) {
  return json({ ok: false, error: message, code }, status, corsHeaders(request, env));
}

function constantTimeEqual(a, b) {
  const left = new TextEncoder().encode(String(a));
  const right = new TextEncoder().encode(String(b));
  let diff = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let i = 0; i < length; i++) diff |= (left[i] || 0) ^ (right[i] || 0);
  return diff === 0;
}

function authorized(request, env) {
  const expected = env.NOVA_VAULT_TOKEN;
  const supplied = request.headers.get("Authorization") || "";
  return Boolean(expected && supplied.startsWith("Bearer ") && constantTimeEqual(supplied.slice(7), expected));
}

function fileStub(env, id) {
  return env.VAULT_FILES.getByName(id);
}

function indexStub(env) {
  return env.VAULT_INDEX.getByName("nova-vault-global-index-v1");
}

export class VaultFile extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS file_meta (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          mime TEXT NOT NULL,
          size INTEGER NOT NULL,
          status TEXT NOT NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )
      `);
      ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS file_chunks (
          part_index INTEGER PRIMARY KEY,
          data BLOB NOT NULL,
          byte_length INTEGER NOT NULL
        )
      `);
    });
  }

  async initialize(meta) {
    const now = new Date().toISOString();
    this.ctx.storage.sql.exec(
      "INSERT INTO file_meta (id,name,mime,size,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?)",
      meta.id, meta.name, meta.mime, meta.size, "uploading", now, now
    );
    return { ...meta, status: "uploading", createdAt: now };
  }

  async putChunk(partIndex, bytes) {
    if (!Number.isInteger(partIndex) || partIndex < 0) throw new Error("invalid_part_index");
    if (!(bytes instanceof Uint8Array) || bytes.byteLength < 1 || bytes.byteLength > CHUNK_SIZE) throw new Error("invalid_chunk_size");
    const meta = this.ctx.storage.sql.exec("SELECT size,status FROM file_meta LIMIT 1").toArray()[0];
    if (!meta || meta.status !== "uploading") throw new Error("upload_not_open");
    const expectedParts = Math.ceil(meta.size / CHUNK_SIZE);
    if (partIndex >= expectedParts) throw new Error("part_out_of_range");
    const expectedLength = partIndex === expectedParts - 1 ? meta.size - partIndex * CHUNK_SIZE : CHUNK_SIZE;
    if (bytes.byteLength !== expectedLength) throw new Error("part_length_mismatch");
    this.ctx.storage.sql.exec(
      "INSERT INTO file_chunks (part_index,data,byte_length) VALUES (?,?,?) ON CONFLICT(part_index) DO UPDATE SET data=excluded.data, byte_length=excluded.byte_length",
      partIndex, bytes, bytes.byteLength
    );
    return { partIndex, byteLength: bytes.byteLength };
  }

  async complete() {
    const meta = this.ctx.storage.sql.exec("SELECT * FROM file_meta LIMIT 1").toArray()[0];
    if (!meta) throw new Error("file_not_found");
    if (meta.status === "ready") return this.metadata();
    const aggregate = this.ctx.storage.sql.exec("SELECT COUNT(*) AS parts, COALESCE(SUM(byte_length),0) AS bytes FROM file_chunks").one();
    const expectedParts = Math.ceil(meta.size / CHUNK_SIZE);
    if (aggregate.parts !== expectedParts || aggregate.bytes !== meta.size) throw new Error("upload_incomplete");
    this.ctx.storage.sql.exec("UPDATE file_meta SET status='ready',updated_at=? WHERE id=?", new Date().toISOString(), meta.id);
    return this.metadata();
  }

  async metadata() {
    const row = this.ctx.storage.sql.exec("SELECT * FROM file_meta LIMIT 1").toArray()[0];
    if (!row) return null;
    return { id: row.id, name: row.name, mime: row.mime, size: row.size, status: row.status, createdAt: row.created_at, updatedAt: row.updated_at };
  }

  async remove() {
    this.ctx.storage.sql.exec("DELETE FROM file_chunks");
    this.ctx.storage.sql.exec("DELETE FROM file_meta");
    return true;
  }

  async fetch(request) {
    if (request.method !== "GET") return new Response("Method Not Allowed", { status: 405 });
    const meta = await this.metadata();
    if (!meta || meta.status !== "ready") return new Response("Not Found", { status: 404 });
    const range = request.headers.get("Range");
    let start = 0, end = meta.size - 1, status = 200;
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!match) return new Response(null, { status: 416, headers: { "content-range": `bytes */${meta.size}` } });
      if (match[1]) start = Number(match[1]);
      if (match[2]) end = Number(match[2]);
      if (!match[1] && match[2]) start = Math.max(0, meta.size - Number(match[2]));
      end = Math.min(end, meta.size - 1);
      if (start > end || start >= meta.size) return new Response(null, { status: 416, headers: { "content-range": `bytes */${meta.size}` } });
      status = 206;
    }
    const firstPart = Math.floor(start / CHUNK_SIZE);
    const lastPart = Math.floor(end / CHUNK_SIZE);
    let cursor = start;
    const sql = this.ctx.storage.sql;
    const body = new ReadableStream({
      pull(controller) {
        if (cursor > end) { controller.close(); return; }
        const partIndex = Math.floor(cursor / CHUNK_SIZE);
        if (partIndex > lastPart) { controller.close(); return; }
        const row = sql.exec("SELECT data FROM file_chunks WHERE part_index=?", partIndex).toArray()[0];
        if (!row) { controller.error(new Error("stored_chunk_missing")); return; }
        const bytes = row.data instanceof Uint8Array ? row.data : new Uint8Array(row.data);
        const localStart = cursor - partIndex * CHUNK_SIZE;
        const localEnd = Math.min(bytes.byteLength, end - partIndex * CHUNK_SIZE + 1);
        controller.enqueue(bytes.slice(localStart, localEnd));
        cursor = partIndex * CHUNK_SIZE + localEnd;
      }
    });
    const headers = new Headers({
      "content-type": meta.mime || "application/octet-stream",
      "content-length": String(end - start + 1),
      "accept-ranges": "bytes",
      "content-disposition": `attachment; filename*=UTF-8''${encodeURIComponent(meta.name)}`,
      "cache-control": "private, no-store"
    });
    if (status === 206) headers.set("content-range", `bytes ${start}-${end}/${meta.size}`);
    return new Response(body, { status, headers });
  }
}

export class VaultIndex extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS files (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          mime TEXT NOT NULL,
          size INTEGER NOT NULL,
          created_at TEXT NOT NULL
        );
      `);
    });
  }
  async add(meta) {
    this.ctx.storage.sql.exec(
      "INSERT INTO files (id,name,mime,size,created_at) VALUES (?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,mime=excluded.mime,size=excluded.size",
      meta.id, meta.name, meta.mime, meta.size, meta.createdAt
    );
    return true;
  }
  async remove(id) {
    this.ctx.storage.sql.exec("DELETE FROM files WHERE id=?", id);
    return true;
  }
  async list() {
    return this.ctx.storage.sql.exec("SELECT id,name,mime,size,created_at AS createdAt FROM files ORDER BY created_at DESC LIMIT 500").toArray();
  }
}

export default {
  async fetch(request, env) {
    const headers = corsHeaders(request, env);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    const url = new URL(request.url);
    if (url.pathname === "/health") {
      return json({ ok: true, service: "NOVA Vault", version: "0.1.0", authConfigured: Boolean(env.NOVA_VAULT_TOKEN), storage: "Durable Objects SQLite chunks", chunkSize: CHUNK_SIZE, maxFileBytes: MAX_FILE_BYTES }, 200, headers);
    }
    if (!url.pathname.startsWith("/v1/")) return error("not_found", 404, request, env, "not_found");
    if (!env.NOVA_VAULT_TOKEN) return error("vault_auth_not_configured", 503, request, env, "auth_not_configured");
    if (!authorized(request, env)) return error("unauthorized", 401, request, env, "unauthorized");

    try {
      if (url.pathname === "/v1/uploads" && request.method === "POST") {
        const input = await request.json();
        const size = Number(input.size);
        if (!Number.isSafeInteger(size) || size < 1 || size > MAX_FILE_BYTES) return error("file_size_out_of_range", 413, request, env, "file_size");
        const id = crypto.randomUUID();
        const meta = { id, name: safeName(input.name), mime: String(input.mime || "application/octet-stream").slice(0, 160), size };
        await fileStub(env, id).initialize(meta);
        return json({ ok: true, uploadId: id, chunkSize: CHUNK_SIZE, parts: Math.ceil(size / CHUNK_SIZE) }, 201, headers);
      }

      const partMatch = /^\/v1\/uploads\/([0-9a-f-]{36})\/parts\/(\d+)$/.exec(url.pathname);
      if (partMatch && request.method === "PUT") {
        const bytes = new Uint8Array(await request.arrayBuffer());
        if (bytes.byteLength > CHUNK_SIZE) return error("chunk_too_large", 413, request, env, "chunk_size");
        const result = await fileStub(env, partMatch[1]).putChunk(Number(partMatch[2]), bytes);
        return json({ ok: true, ...result }, 200, headers);
      }

      const completeMatch = /^\/v1\/uploads\/([0-9a-f-]{36})\/complete$/.exec(url.pathname);
      if (completeMatch && request.method === "POST") {
        const stub = fileStub(env, completeMatch[1]);
        const meta = await stub.complete();
        await indexStub(env).add(meta);
        return json({ ok: true, file: meta }, 200, headers);
      }

      if (url.pathname === "/v1/files" && request.method === "GET") {
        return json({ ok: true, files: await indexStub(env).list() }, 200, headers);
      }

      const fileMatch = /^\/v1\/files\/([0-9a-f-]{36})$/.exec(url.pathname);
      if (fileMatch && request.method === "GET") return fileStub(env, fileMatch[1]).fetch(request);
      if (fileMatch && request.method === "DELETE") {
        await fileStub(env, fileMatch[1]).remove();
        await indexStub(env).remove(fileMatch[1]);
        return json({ ok: true }, 200, headers);
      }
      return error("not_found", 404, request, env, "not_found");
    } catch (err) {
      const known = String(err?.message || "internal_error");
      const status = known === "file_not_found" ? 404 : known === "upload_incomplete" ? 409 : known.startsWith("invalid_") || known.endsWith("_mismatch") || known.endsWith("_range") || known === "upload_not_open" || known === "part_out_of_range" ? 400 : 500;
      return error(known, status, request, env, known);
    }
  }
};
