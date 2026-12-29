# QUBIRA unified platform architecture

## Product decision
QUBIRA is the only customer-facing product identity. Internal upstream project names are not shown in navigation or page chrome. Original licenses and notices remain in source and legal/about areas.

## Available modules shown in the portal
- QUBIRA FILE: current file-processing application served under the QUBIRA origin.
- QUBIRA DATABASE: current in-browser SQL playground; it is explicitly isolated from the production D1 database.

AI, CAPTCHA/security-as-a-service, self-hosted Git hosting, and customer code hosting are hidden from the product catalog until a deployable backend, access model, abuse controls, and end-to-end tests exist.

## Shared control plane (target API contract)
- `/api/v1/auth/*`: sessions, logout, MFA/verification lifecycle.
- `/api/v1/me`: current principal and roles.
- `/api/v1/projects/*`: projects and environments.
- `/api/v1/keys`: create/list/revoke scoped API keys; raw key returned once only, hash stored, never logged.
- `/api/v1/files/*`: file metadata and signed upload/download operations.
- `/api/v1/databases/*`: isolated database workspaces and query execution.
- `/api/v1/audit/*`: append-only security events.

Every request uses one session/API-key middleware, tenant scoping, least-privilege scopes, rate limits, CSRF protection for cookie sessions, CORS allowlists, and audit logging. API keys must be generated from a cryptographically secure random source, stored as a one-way hash, displayed only once, revocable, expiring, and scoped. No master Cloudflare token belongs in browser code.

## Storage mapping
- D1: users, projects, key hashes, role bindings, audit metadata, resource metadata.
- KV: low-risk cached configuration and revocation/version hints only; never rely on KV alone for immediate key revocation.
- Durable Objects: coordination, background-job state, rate-limit counters, and live sessions where strong consistency is required.
- R2: object/file contents only after explicit account-level enablement and budget review. It is not enabled by this PR.

## Git hosting decision
Do not promise a full GitHub replacement on Workers-only compute. Git smart HTTP needs durable pack/object storage, refs locking, auth, quotas, garbage collection, and backup/restore. Cloudflare Workers + D1/KV alone is not a suitable Git object store. Evaluate a Git-compatible service backed by durable object storage and a Worker gateway; R2 is the natural Cloudflare storage layer, but requires separate enablement and verification. Until then use GitHub as source control and Workers Builds/CI integration.

## Background work
Use Cloudflare Workflows or Agents SDK with Durable Objects for resumable, checkpointed jobs and retries. A seven-day campaign must be bounded by an expiry timestamp, maximum runtime per task, concurrency limit, audit log, and explicit approval gates for production changes. It is not an infinite Worker invocation; Cloudflare scheduled triggers start bounded executions.

## Design system
The portal uses QUBIRA's original mark, dark navy surfaces, electric-blue/cyan accents, RTL navigation, consistent cards, spacing, focus states, reduced-motion support, and responsive breakpoints. Kumo may be used as an MIT-licensed component foundation with its copyright/license notices retained.
