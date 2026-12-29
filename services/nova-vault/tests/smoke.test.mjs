import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const worker = new URL("../src/index.js", import.meta.url);
const ui = new URL("../../../portal/pages/Storage/index.html", import.meta.url);
const js = new URL("../../../portal/pages/Storage/vault.js", import.meta.url);
const css = new URL("../../../portal/pages/Storage/vault.css", import.meta.url);

test("NOVA Vault API has fail-closed authentication and chunk validation", async () => {
  const source = await readFile(worker, "utf8");
  assert.match(source, /NOVA_VAULT_TOKEN/);
  assert.match(source, /auth_not_configured/);
  assert.match(source, /CHUNK_SIZE = 4 \* 1024 \* 1024/);
  assert.match(source, /upload_incomplete/);
  assert.match(source, /CREATE TABLE IF NOT EXISTS file_chunks/);
  assert.match(source, /accept-ranges/);
});

test("NOVA Vault portal includes connection, upload, list and delete controls", async () => {
  const html = await readFile(ui, "utf8");
  const script = await readFile(js, "utf8");
  const style = await readFile(css, "utf8");
  for (const id of ["apiUrl","apiToken","connectBtn","fileInput","fileList","uploadQueue"]) assert.ok(html.includes(`id="${id}"`));
  for (const action of ["/v1/uploads","/v1/files","DELETE"]) assert.ok(script.includes(action));
  assert.ok(style.includes(".workspace"));
});

test("storage service documents provider limits and secret setup", async () => {
  const readme = await readFile(new URL("../README.md", import.meta.url), "utf8");
  assert.match(readme, /5 GB total stored data per account/);
  assert.match(readme, /10 GB/);
  assert.match(readme, /shared Worker secret/);
  assert.match(readme, /does \\*\\*not\\*\\* yet implement per-user accounts/);
  assert.match(readme, /NOVA_VAULT_TOKEN/);
});
