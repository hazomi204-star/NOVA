# NOVA Platform

NOVA is a unified entry point for independently maintained open-source modules.

## Layout
- `portal/`: unified Arabic-first NOVA landing page deployed at the repository root.
- `OpenFile`: built output of the OpenFile-derived NOVA FILE application.
- `modules/sqlime`: SQLime source as a Git submodule.
- `modules/cap`: Cap source as a Git submodule.
- `modules/workerd`: Cloudflare workerd source as a Git submodule.

The source projects remain separate modules so their build systems, licenses, security assumptions, and upstream histories are preserved. The submodule pointers pin exact upstream-derived commits.

## Hosting boundaries
- GitHub Pages serves the static NOVA portal and NOVA FILE frontend.
- SQLime is a browser-side SQLite/WASM application and keeps its own build workflow.
- Cap's dashboard and verification API require a Cloudflare Worker with its D1, rate-limit, and secret bindings; GitHub Pages alone cannot run that backend.
- workerd is a runtime/server project, not a static website or a Worker application to deploy inside itself.

The Pages workflow runs from `main`, builds NOVA FILE, checks its generated assets, places it under `/NOVA/OpenFile/`, and publishes the NOVA portal at the site root.
