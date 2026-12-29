# QUBIRA — Ten-Workstream Repair Cell

**Status:** operational work plan; not a claim that ten autonomous runtimes have been deployed.

## Operating model
One coordinator assigns bounded tasks to ten specialist workstreams. Each work item has an owner, scope, priority, allowed operations, dependencies, acceptance tests, checkpoint, evidence, and final status (`done`, `blocked`, `failed`, or `needs-approval`). Parallel execution is permitted only for independent read-only audits or isolated branch work. Shared files and production resources are serialized.

The scheduled coordinator runs daily and can be triggered manually. A seven-day campaign is represented by an explicit campaign record with `startedAt`, `expiresAt`, maximum attempts, per-task timeout, concurrency ceiling, and durable checkpoints. It is not an infinite Worker invocation. Runtime implementation should use Cloudflare Agents SDK + SQLite-backed Durable Objects, Workflows for multi-step jobs, and bounded queues/retries. Do not deploy a Durable Object migration until the Worker source and rollback plan are verified.

## Ten specialist workstreams

| ID | Workstream | Primary responsibility | Acceptance evidence |
|---|---|---|---|
| Q01 | Workers Reliability | Worker exceptions, startup, bindings, health | Reproducible request tests and deployment health |
| Q02 | Pages & Domains | Pages builds, custom-domain attachment, DNS/route inventory | Successful build/deploy and verified hostname |
| Q03 | Brand & Experience | QUBIRA mark, design tokens, RTL, responsive shell | Desktop/mobile visual and accessibility checks |
| Q04 | FILE Runtime | JS chunks, WASM, workers, asset base paths, startup | No fatal console errors; core file workflow passes |
| Q05 | Data Integrity | D1/KV bindings, migrations, tenant isolation, backups | Read-only integrity checks and migration tests |
| Q06 | API & Identity | Versioned routes, sessions, API-key lifecycle | Contract tests, scope enforcement, hash-only storage |
| Q07 | Security | Secrets exposure, dependency advisories, CORS, rate limits | Secret scan, reviewed audit report, regression tests |
| Q08 | QA & Browser | Critical journeys, mobile layout, console/network errors | Recorded browser run with reproducible pass/fail |
| Q09 | CI/CD & Source | Branches, workflows, build artifacts, rollback | Green required checks and immutable release evidence |
| Q10 | Background Operations | Schedules, checkpoints, retries, alerts, expiry | Recovery test and proof that expired jobs stop |

## Current evidence snapshot (2026-12-29)

- Cloudflare account currently lists seven Workers: `adawat-app`, `hazomi-portfolio-admin`, `hazomi-portfolio-api`, `hazomi-portfolio-web`, `nova`, `nova-suite-mcp`, and `nova-tools-ai`.
- The `nova` Worker has the `qubera.us.ci` custom domain enabled; no separate Workers route is configured for that zone. Do not alter DNS or domain ownership as part of this repair cell.
- `nova-db` is present with 18 tables; `nova-kv` exists. This is inventory only, not proof that all data flows work.
- Production Worker bindings include `ADMIN_BOOTSTRAP_TOKEN` and `CODE_PEPPER` as secret bindings, plus `APP_NAME`, `APP_ORIGIN`, `ASSETS`, `DB`, and `KV`. Secret values were not read.
- The QUBIRA portal validation workflow passes; CodeQL passes; Gitleaks passes.
- Security checks fail in the npm production-dependency audit gate: 5 high and 3 moderate advisories are reported. High findings include `domutils` (GHSA-42h4-gpjh-8xhf and GHSA-67qx-9g9r-35qr), `es-toolkit` (GHSA-mc5p-3gj7-h877), `node-forge` (GHSA-9qhm-wq3j-j774 and GHSA-q5xr-2c22-5qfr), and multiple `tar` advisories. `es-toolkit` is patched in 1.53.1; `node-forge` fixes are in 1.4.6/1.5.0. `domutils` 3.x has no patch; the upstream fix is 4.1.0 and incompatible with the current cheerio/domutils 3.x dependency path. The `tar` remediation spans a major version boundary for the current 7.x line, so blindly forcing it may break npm/build tooling. Do not weaken the gate or add blanket allowlist entries; update safe direct/transitive dependencies, then run build/tests and re-evaluate unresolved upstream issues.
- Prior live smoke tests found `/api/v1/keys` returns 404 and `/tools/` displays a startup-failure screen. These are P0 functional blockers until retested and fixed.

## Authorization boundaries

Pre-authorized: read-only inventory; tests; documentation; reversible source-code fixes on feature branches; CI improvements; draft pull requests; isolated staging tests.

Still prohibited without a separate approval: DNS/route changes; secret rotation or value reads; auth-policy changes; production D1 schema/data changes; deletion/recreation of Workers, Pages, databases, or repositories; paid plan changes or paid resources; destructive cleanup; production migrations that lack a tested rollback.

## API key implementation gate

Do not expose an API-key creation UI until all are implemented and tested:
- cryptographically secure random key generation;
- show raw key once only;
- store only a strong one-way hash (with key prefix/id for lookup);
- scopes, expiry, revocation and rotation;
- tenant binding and server-side authorization;
- rate limits and audit events that never log the raw key;
- CSRF protections for cookie sessions and strict CORS;
- tests for cross-tenant access, expired/revoked keys, replay and brute force.

## Seven-day campaign lifecycle

1. Create a campaign with a fixed expiry timestamp seven days after start.
2. Split work into bounded jobs, each with explicit timeout, retry budget and concurrency limit.
3. Persist checkpoint and evidence after every completed stage.
4. On transient errors, retry with exponential backoff and jitter; on repeated failures, mark blocked and alert.
5. Stop scheduling new jobs at expiry; allow only bounded cleanup/reporting.
6. Never claim 24/7 uptime. Workers sleep between scheduled or event-driven invocations.

## Definition of done
A workstream is complete only when its acceptance evidence is recorded. A green documentation check does not prove backend readiness. A successful deployment does not prove user journeys. Production is considered ready only after end-to-end tests pass for every advertised module.
