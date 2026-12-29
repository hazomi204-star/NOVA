# NOVA Vault

NOVA Vault is NOVA's own application-level file storage service. It does not use R2 or S3. File bytes are stored as 4 MiB BLOB chunks in SQLite-backed Durable Objects; an index Durable Object stores file metadata. The HTTP API is implemented by a standalone Cloudflare Worker.

## Current scope

- Create resumable upload sessions.
- Upload files in independently retryable chunks.
- Verify all expected chunks and byte counts before marking a file ready.
- List, download (including byte ranges), and delete files.
- Require a Worker secret named `NOVA_VAULT_TOKEN`; protected routes fail closed until configured.
- Restrict browser CORS to the configured origins.

## Important storage limits

This is a custom storage engine and API, not a new physical storage network. The durable bytes still live on Cloudflare Durable Objects. Cloudflare currently documents a 5 GB aggregate SQLite storage allowance on Workers Free; Paid usage includes 5 GB-month and then is billed per GB-month, with a 10 GB per-object limit. The app's 900 MiB per-file cap is a conservative product limit, not a Cloudflare quota. BLOB rows are limited to 8 MB, so NOVA uses 4 MiB chunks. Storage and compute can incur charges on paid plans. Do not promise unlimited or free storage.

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
