# QUBERA API v1 keys alias — 29 Dec 2026

## Implementation
Cloudflare Worker `nova` now normalizes these compatibility paths before the existing authentication route dispatcher:

- `/api/v1/keys` → `/api/me/tokens`
- `/api/v1/keys/{id}` → `/api/me/tokens/{id}`

This is a path alias only. It does not add a second token system, a new table, or a new credential store.

## Inherited controls
Both paths continue through the same existing handler and therefore retain:
- HttpOnly Secure SameSite=Lax cookie session authentication.
- CSRF checks on state-changing cookie-session requests.
- Password confirmation unless the session has a recent step-up.
- Per-user token ownership scoping for list/revocation.
- Cryptographically random 32-byte token material.
- SHA-256 hash-only persistence; raw token is returned once only.
- Prefix-based token identification without returning the secret on list.
- Scope allowlist: `read` and `write`; read scope accepts read/write token.
- Expiry support capped at 365 days, maximum 20 active tokens per user.
- Audit events for token creation and revocation.

## Live unauthenticated tests
- `GET /api/v1/keys` → HTTP 401.
- `GET /api/me/tokens` → HTTP 401.
- Unauthenticated `POST /api/v1/keys` → HTTP 401 before reading the request body or writing anything.
- Unauthenticated `DELETE /api/v1/keys/tok_unauthenticated-smoke-test` → HTTP 401 before revocation logic.
- `GET /api/health` remains HTTP 200, app QUBERA, DB ok.

The smoke test never authenticates, creates, reads or revokes any user's key. It verifies that the compatibility path is protected and cannot leak a user's token list.

## Important limits
The existing token issuance route still allows a caller to request no expiry by sending `expiresInDays: 0` or omitting the field. The API accepts an expiry between 1 and 365 days when supplied. This alias does not change that pre-existing contract; decide and test a platform-wide default expiry policy before presenting API keys as broadly production-ready.

## Deployment
Content-only update to Worker `nova`; no metadata, bindings, DNS, domain route, D1 schema/data, KV, or secrets changed. Prior deployment remains in Cloudflare history for rollback.
