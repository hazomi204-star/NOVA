# NOVA Vault

NOVA Vault is NOVA's own application-level file storage service. It does not use R2 or S3. File bytes are stored as 4 MiB BLOB chunks in SQLite-backed Durable Objects; an index Durable Object stores file metadata. The HTTP API is implemented by a standalone Cloudflare Worker.

## Security and deployment status

The current prototype uses one shared Worker secret (`NOVA_VAULT_TOKEN`) for all authorized requests. It does **not** yet implement per-user accounts, tenant isolation, per-user quotas, or scoped API keys. Anyone who receives that token can access every file in this Vault instance. Keep it restricted to an owner-operated staging environment; do not distribute it to customers or call this a production multi-user private cloud until identity, tenant-scoped authorization, quotas, audit logging, backup/export, key rotation/revocation, and malware scanning are implemented and tested.

The Worker configuration intentionally does not contain the secret value. Protected routes fail closed until the account owner provisions it as a Worker secret. No token should be stored in source control, URLs, browser storage, or public HTML.

## Current scope

- Create resumable upload sessions.
- Upload files in independently retryable chunks.
- Verify all expected chunks and byte counts before marking a file ready.
- List, download (including byte ranges), and delete files.
- Require a Worker secret named `NOVA_VAULT_TOKEN`; protected routes fail closed until configured.
- Restrict browser CORS to the configured origins.

## Important storage limits

This is a custom storage engine and API, not a new physical storage network. The durable bytes still live on Cloudflare Durable Objects. Cloudflare currently documents these Workers Free SQLite-backed Durable Object allowances: 5 GB total stored data per account, 5 million SQL rows read per day, 100,000 SQL rows written per day, and 100,000 Durable Object requests per day. The general per-object SQLite storage limit is 10 GB; the account-wide 5 GB Free limit is reached first. Free-tier daily limits are shared with the account's other Durable Objects and operations can fail when a limit is exceeded; do not assume the entire quota is available to NOVA Vault. Workers Paid has included monthly allowances and bills usage above them. The app's 900 MiB per-file cap is a conservative product limit, not a Cloudflare quota. SQL BLOB values are limited to 8 MB, so NOVA uses 4 MiB chunks. Do not promise unlimited storage or no-cost use beyond Free quotas. See [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/) and [Durable Objects limits](https://developers.cloudflare.com/durable-objects/platform/limits/).

Each file currently has its own Durable Object, which avoids placing all binary content into one hot object. The metadata index is a separate Durable Object. This first release is intentionally capped at 900 MiB per file and 500 files in the listing response. Production multi-user quotas, per-user identities, encryption-at-rest key management, malware scanning, lifecycle policies, backups/export, and admin controls remain follow-up work.

## Deploy

From this directory:

```sh
npx wrangler deploy
npx wrangler secret put NOVA_VAULT_TOKEN
```

Set `NOVA_VAULT_TOKEN` to a long random secret. Never commit it to Git. The portal asks the administrator for the Worker URL and token; the token is held only in page memory and is not written to local storage.

After deployment, test `GET /health`, then authenticate and exercise create-upload, PUT parts, complete, list, download, range download, and delete.

## API

- `GET /health` — public service readiness, no file data.
- `POST /v1/uploads` — JSON `{name,mime,size}`; returns upload ID and chunk size.
- `PUT /v1/uploads/:id/parts/:partIndex` — raw binary chunk.
- `POST /v1/uploads/:id/complete` — validates and indexes the uploaded file.
- `GET /v1/files` — list file metadata.
- `GET /v1/files/:id` — download, supports a single HTTP Range.
- `DELETE /v1/files/:id` — permanently deletes file chunks and index entry.

All `/v1/*` routes require `Authorization: Bearer <NOVA_VAULT_TOKEN>`.
