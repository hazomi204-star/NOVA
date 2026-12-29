# QUBERA × NOVA — Platform Modernization Plan

> Status: foundation plan only. This branch does not change production Cloudflare resources or the live site.
> Company: **QUBERA** · Flagship product: **NOVA** · Current production origin: `https://nova.qubera.workers.dev`

## 1. Product and brand model

- QUBERA is the parent company and platform operator.
- NOVA is the flagship product: **NOVA by QUBERA**.
- Product modules retain their useful names (NOVA FILE, NOVA SQL, NOVA AI, NOVA Verify, NOVA Runtime), but share one design system, navigation, localization, identity, and account model.
- Open-source licenses and original author notices must remain intact. Rebrand the product experience and attribution only where legally permitted; never erase upstream copyright/license notices.

## 2. Findings from the live Cloudflare visual audit

Inspected 16 routes on the live Cloudflare Worker site:
`/`, `/tools/`, `/tools/workspace`, `/tools/about`, `/sql`, `/verify`, `/runtime`, `/docs`, `/runtime/api`, `/login`, `/register`, `/forgot-password`, `/about`, `/status`, `/privacy`, `/licenses`.

- NOVA's Arabic RTL dark shell is visually coherent and has a rendered SVG logo.
- `/tools/` switches to a separate English/light OpenFile shell. This is the highest-priority UX defect.
- SQL Lab is a browser-side SQLite/WebAssembly workspace with demo data. This is not proof of a hosted, isolated, password-protected database service.
- Login, registration and password-reset forms are visible; successful authentication and email delivery have not yet been verified.
- No public private-messaging UI or central admin console was found.
- The OpenFile author and upstream project links are still visible. Preserve required notices, but remove unrelated product-navigation fragmentation and add NOVA/QUBERA product framing.

## 3. Current Cloudflare footprint observed

Seven Workers exist: `nova`, `nova-tools-ai`, `nova-suite-mcp`, `hazomi-portfolio-api`, `hazomi-portfolio-web`, `hazomi-portfolio-admin`, `adawat-app`.

Three Pages projects exist: `nova-tools-ai-web`, `hazomi-portfolio-admin`, `hazomi-portfolio-web`.

Existing storage includes D1 databases `nova-db` and `portfolio-content-db`, plus KV namespace `nova-kv`. The main NOVA Worker has ASSETS, D1 and KV bindings. The AI Worker has an AI binding and configured provider/database environment. The portfolio API has a separate D1 database.

Known operational issues to resolve before expansion:
- `nova-tools-ai-web` latest Pages deployments failed at repository clone with “Repository not found” for its configured GitHub source. Do not repeatedly redeploy until GitHub access/repository identity is corrected.
- Portfolio Pages hostnames previously returned 522; the portfolio API direct health check worked, but the web-to-API proxy path previously returned 1042.
- Portfolio API has an `ADMIN_TOKEN` configured as plain text in Worker variables; migrate to a secret binding only after a safe, explicit secret handoff/rotation plan.
- Several Workers have no observability logs enabled. Review and enable useful logs without recording secrets or sensitive query strings.
- R2 was not enabled; keep storage architecture on free/current resources until cost and quota are explicitly approved.

## 4. Target architecture

### A. One product shell

- One QUBERA/NOVA header, navigation, footer, responsive layout, theme system, and Arabic/English localization.
- Keep module URLs stable where possible. Mount NOVA FILE under the shared shell instead of allowing its standalone header to replace NOVA navigation.
- Shared route registry and app launcher; module routes include Files, SQL, AI Studio, Verify, Runtime, API Explorer, Docs, Messages, Account and Admin.
- Unified component library: typography, spacing, buttons, cards, forms, dialogs, notifications, status indicators and accessibility tokens.

### B. API gateway and service boundaries

- Use the NOVA Worker as the authenticated API gateway/BFF, with versioned routes such as `/api/v1/auth`, `/api/v1/users`, `/api/v1/messages`, `/api/v1/databases`, `/api/v1/files`, `/api/v1/ai`, `/api/v1/audit`.
- Keep AI, file processing, verification, SQL/database control and portfolio services modular behind explicit service bindings or authenticated internal APIs.
- Standardize response envelopes, error codes, request IDs, rate limits, CORS allowlists, pagination and audit events.
- Never expose provider keys, database passwords, admin tokens, internal service credentials or raw secrets to the browser.

### C. Identity and access

- Establish one user/session model and shared auth middleware.
- Support email verification, password reset, secure session revocation, optional Google/GitHub OAuth, role-based access control and admin audit trails.
- Verify the actual email provider configuration and delivery before claiming verification works.
- Add login throttling, CSRF protections where relevant, secure cookie settings, password hashing, session rotation and recovery flows.
- Do not test by creating real users or sending messages without a dedicated test account and explicit test destination.

### D. Messaging

- Build authenticated inbox, conversation list, message thread, unread counts, attachments metadata, abuse reporting and admin moderation/audit.
- Store message metadata and content in D1 initially; apply strict per-user authorization to every query.
- Email notifications are optional and must be tested against a verified sender configuration. Never expose the receiving mailbox publicly.

### E. Database product (real hosted databases)

- Separate the in-browser SQLite playground from the hosted database control plane.
- First release: create/list/rename/archive logical database workspaces with ownership, quotas, region/engine metadata, schema browser, SQL editor, query history, backups/export, access control and audit.
- For Cloudflare D1, provision databases through Cloudflare control APIs and bind them through controlled service operations. D1 is not a conventional public SQL endpoint with a user password; do not invent host/port/user/password fields for D1.
- If conventional host/user/password connection strings are a hard requirement, evaluate a compatible managed Postgres/MySQL provider separately and show pricing/limits before provisioning. Do not silently create paid resources.
- Generate credentials only for engines that actually support them; store hashes/secret material securely, show one-time secrets only when generated, support rotation/revocation, and never log them.
- Enforce tenant isolation, query timeouts, quotas, migrations, backups and restore drills before public release.

### F. Files and object storage

- Keep browser-local processing for supported NOVA FILE tools.
- Use existing bindings first. R2 is deferred until explicitly approved because it may incur cost.
- Design storage adapters and quotas so an object store can be connected later without coupling the UI to one vendor.

### G. Central Control Center (the requested “one button” tool)

Create a QUBERA Control Center page for authorized administrators:
- Overview: service health, deployments, requests, quotas and alerts.
- Modules: Workers, Pages, D1, KV, AI providers, verification, messages and file storage.
- Safe actions: inspect health, view deployment status, run read-only diagnostics, validate configuration and open logs.
- Guarded actions: deploy, change routes/domains, create databases, rotate credentials, change access policies and delete/archive resources. These require explicit confirmation, preview/diff and audit entry.
- “One button” means one coherent control surface and orchestrated workflow—not bypassing each service's permissions or safety checks.

## 5. 100 specialist roles without pretending there are 100 running agents

Implement a task-orchestration registry with 100 named specialist roles grouped into: product architecture, frontend, accessibility/localization, API/backend, identity/security, database, messaging, AI, file processing, Cloudflare operations, testing, documentation, observability and release management.

Initially these are task roles handled by a bounded number of actual workers/agents. Each task needs owner, scope, inputs, allowed tools, budget, acceptance tests, status and audit trail. Spawn separate runtime agents only when the infrastructure, credentials, quotas and monitoring exist. Never claim 100 independent agents are online unless verified.

## 6. Delivery phases and acceptance gates

### Phase 0 — Baseline and protection
- Export/read current Worker settings, bindings, routes, D1 schemas and Pages deployment configuration.
- Record current production URLs and rollback versions.
- Confirm source-of-truth repository for every live Worker/Pages project.
- Add smoke tests for home, login form, API health, SQL Lab, tools route and existing APIs.
- No destructive changes.

### Phase 1 — QUBERA identity and unified shell
- Design QUBERA logo/brand lockup and “NOVA by QUBERA”.
- Add a shared shell and route registry.
- Embed OpenFile routes in the NOVA shell; localize navigation and shared chrome to Arabic/English.
- Preserve OpenFile licensing/attribution.
- Acceptance: no shell switch at `/tools/`; all routes keep consistent navigation, theme and language direction.

### Phase 2 — Gateway and account foundation
- Document and normalize API routes.
- Consolidate session/auth middleware and RBAC.
- Validate registration, email verification, login, logout, reset and session revocation with dedicated test accounts.
- Acceptance: negative authorization tests prove users cannot access other users' records.

### Phase 3 — Database service
- Ship a real database workspace control plane, not a demo-only SQLite editor.
- Start with D1 provisioning and explain D1's connection model accurately.
- Add schema browser, query runner, audit, export and quotas.
- Add external Postgres/MySQL only after cost approval and a clear provider choice.
- Acceptance: create/query/delete test database in a sandbox account; isolation and backup/restore tests pass.

### Phase 4 — Messaging and files
- Build private messages and secure notification workflow.
- Add local file workflows first; connect object storage only after approval.
- Acceptance: authorization, attachment limits, rate limits and mail delivery tests pass.

### Phase 5 — Control Center and operations
- Add read-only diagnostics and guarded one-click workflows with approvals.
- Repair Pages repository authorization and portfolio proxy errors.
- Improve observability and alerts without exposing secrets.
- Acceptance: staging deployment, smoke tests, rollback drill and production approval.

### Phase 6 — AI and specialist task orchestration
- Normalize Gemini/Groq/Cloudflare AI providers behind the gateway.
- Add provider health, budgets, model selection, prompt/version controls and audit.
- Add the 100-role task registry and measured execution.
- Acceptance: provider failover tests, rate/budget limits and task audit are verified.

## 7. Non-negotiable security and release rules

- No secrets in source, logs, URLs, browser bundles or screenshots.
- No production database writes during discovery.
- No resource deletion or paid-service activation without explicit per-action confirmation.
- No changing all routes/domains at once. Use staging, compatibility aliases where supported, and rollback.
- No claims of “complete/no defects” without automated and manual acceptance tests.
- Preserve user data, original licenses, and existing working routes.

## 8. Immediate next engineering actions

1. Map the live Worker source to its exact GitHub repository and commit.
2. Inspect the current NOVA frontend source and identify the router/shell boundary around `/tools/`.
3. Create a staging branch and implement the shared QUBERA/NOVA shell there.
4. Build a route/API inventory from actual deployed code rather than homepage marketing labels.
5. Add smoke tests and deployment preview before any production rollout.
