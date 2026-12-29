# QUBIRA Mail — isolated backend foundation

This branch adds an initial backend slice. It is not production-ready and is not deployed.

## Included
- Dedicated D1 schema for accounts, pending signups, hashed sessions, recovery tokens and mailbox metadata.
- Worker endpoints for signup, address verification, login/logout, session inspection, recovery-email verification, password reset, message listing and outbound send.
- PBKDF2-HMAC-SHA-256 password hashes with random salts; opaque random session tokens stored as SHA-256 hashes.
- Cloudflare Email Service inbound Worker handler using PostalMime to parse and store message bodies.
- Isolated Wrangler example configuration with a deliberately invalid D1 ID placeholder.

## Mandatory production gates
1. A dedicated Cloudflare D1 database named `qubira-mail-db` has been created and the initial migration applied. Its ID is configured in `wrangler.jsonc`. It is isolated from the existing NOVA production D1 database.
2. Create a separate Worker and configure DB, EMAIL, MAIL_DOMAIN, APP_ORIGIN and MAIL_FROM. Do not commit secrets.
3. Cloudflare Email Sending requires Workers Paid for arbitrary external recipients. On Free, destinations are restricted to verified addresses. The account's previously observed verified-only mode therefore blocks Gmail/Yahoo-wide sending until capability/plan changes.
4. Onboard qubera.us.ci for Email Sending and Email Routing; verify MX, SPF, DKIM and DMARC. Inspect existing DNS first and do not overwrite records blindly.
5. Add an Email Routing rule directing the intended mailbox address pattern to this Worker. A catch-all is a spam/abuse risk and needs stronger rate limiting and quotas.
6. This first inbound slice stores message bodies and headers only. Attachment bytes are not persisted yet. Full MIME attachment storage, malware scanning, spam scoring, threaded reply/forward, full-text search, quotas, admin tools, account export/deletion, abuse reporting and hardened distributed rate limiting remain to be implemented.
7. The D1 counter limiter is a starter safeguard, not a production anti-abuse solution. Add Cloudflare rate-limiting controls or a dedicated Durable Object limiter before public signup.
8. Recovery is disabled until the user verifies the separate recovery address. Email delivery must be operational.
9. The existing Mail preview UI is not yet connected to these endpoints.

## API
- POST /v1/auth/register { email, password, recovery_email }
- POST /v1/auth/verify { token }
- POST /v1/auth/login { email, password }
- POST /v1/auth/logout (Bearer session)
- GET /v1/auth/me (Bearer session)
- POST /v1/auth/recovery/verify { token }
- POST /v1/auth/recovery/request { email }
- POST /v1/auth/recovery/confirm { token, password }
- POST /v1/account/password { current_password, new_password } (Bearer session; revokes all sessions)
- PUT /v1/account/recovery-email { recovery_email } (Bearer session; sends a verification link)
- GET /v1/messages?folder=inbox (Bearer session)
- POST /v1/messages/send { to, subject, text, html } (Bearer session)

## Local setup
The repository contains `wrangler.jsonc` bound to the dedicated QUBIRA Mail D1 database. Install dependencies and run `npm run db:migrate:local` for local development. Production deployment remains blocked until Email Service domain onboarding, routing, provider limits and security gates are verified. Never commit API tokens, passwords or secret values.

This is an engineering foundation for review, not a Gmail-equivalent mailbox service.
