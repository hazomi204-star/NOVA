import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";

test("migration executes in SQLite and creates isolated mail tables",async()=>{
  const sql=await readFile(new URL("../migrations/0001_mail_core.sql",import.meta.url),"utf8");
  const db=new DatabaseSync(":memory:");
  db.exec(sql);
  const tables=db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(x=>x.name);
  for(const name of ["accounts","pending_signups","sessions","email_tokens","mail_messages","auth_rate_limits"])assert.ok(tables.includes(name),name);
  const fk=db.prepare("PRAGMA foreign_key_list(mail_messages)").all();
  assert.ok(fk.some(x=>x.table==="accounts"&&x.from==="account_id"));
  const tokenColumns=db.prepare("PRAGMA table_info(email_tokens)").all().map(x=>x.name);
  assert.ok(tokenColumns.includes("target_email"));
  db.close();
});

test("worker uses salted PBKDF2 and inbound mail handler",async()=>{
  const src=await readFile(new URL("../src/index.js",import.meta.url),"utf8");
  assert.match(src,/PBKDF2_ROUNDS = 310000/);
  assert.match(src,/crypto\.subtle/);
  assert.match(src,/async email\(message,env\)/);
  assert.match(src,/verify_recovery/);
  assert.doesNotMatch(src,/nova-db|NOVA_VAULT_TOKEN|Bearer [A-Za-z0-9_-]{24,}/);
});


test("outbound mail uses the verified platform sender and account reply address", async () => {
  const source = await readFile(new URL("../src/index.js", import.meta.url), "utf8");
  const config = await readFile(new URL("../wrangler.jsonc", import.meta.url), "utf8");
  assert.match(source, /from:env\.MAIL_FROM,replyTo:a\.email,to,subject,text/);
  assert.match(config, /allowed_sender_addresses/);
  assert.match(config, /noreply@qubera\.us\.ci/);
});
