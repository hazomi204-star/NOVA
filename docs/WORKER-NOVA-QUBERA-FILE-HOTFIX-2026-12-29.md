# Worker `nova` — QUBERA FILE production hotfix
Date: 2026-12-29  
Hostname: `https://qubera.us.ci`  
Scope: Worker response headers and FILE wrapper only.

## Changes applied to the live Worker

### 1. Content Security Policy
The original policy blocked the FILE app's verified inline boot snippets and QUBIRA first-visit brand-preference bootstrap. A narrow update added exact SHA-256 hashes and the `unsafe-hashes` keyword for one exact inline fallback click handler. It did **not** add broad `'unsafe-inline'` to `script-src`.

Allowed hashes:
- `sha256-Ggt6p2hFWo1Q1U+Ffdonf1JEGI6ql8u3Kw00y/LBIhc=`
- `sha256-Kxth25NV2dn2PkVw9Ou4mAtAQBmb2yI0Bx3/jhEnT7c=`
- `sha256-EPxzc54CULLMHMYK1j89A054EHWybyg9w1jS5J73QQQ=`
- `sha256-9gOBGqEQINNDuds+tkXbNzih6klbz+KeCyxEj4KRLeM=`

Google font origins were added only to `style-src` and `font-src`:
- `https://fonts.googleapis.com`
- `https://fonts.gstatic.com`

The Cloudflare Insights beacon remains blocked by CSP; analytics is not required for the application to run.

### 2. FILE shell placement
Production DOM inspection showed that `#root` has one direct child wrapper (`div.flex.min-h-screen.flex-col`), and that wrapper contains both `header` and `main#main`. The QUBIRA sidebar/toggle previously queried these as direct children of `#root`, so it failed to mount.

The shell now:
- selects `root.firstElementChild` as the actual layout container;
- marks it with `qbr-file-shell-layout`;
- locates the header and main inside that container;
- inserts the QUBIRA sidebar, mobile toggle, backdrop, ticker and footer into the same container;
- applies grid layout to that container, not the outer React root.

### 3. Startup race guard
A subsequent trace exposed a timing race: the wrapper can execute before React has rendered the first child under `#root`. It now returns safely when the inner shell is absent; the existing MutationObserver then retries mounting when React inserts the shell. This avoids the earlier null-`querySelector` exception.

## Live deployment history

All of these were deployed with the Cloudflare Worker content-only endpoint, preserving script metadata and bindings:

| Deployment | Version | Meaning |
|---|---|---|
| `44f167b2-1bfc-4fe4-a36f-65704d781ba5` | `730c418f-cbce-4e3b-b0b2-eea456f20c54` | CSP hash/font-origin correction |
| `0372a074-fd83-4f62-ba41-1dad2c5eb6f3` | `02562eb3-8cef-4794-9b4d-dd580575dd81` | FILE wrapper targets the inner React shell |
| `fdcc78ac-8fed-4660-90a0-2f2ec0f7512a` | `eaf6bf88-56cd-4eb8-974c-2aae11a052a6` | Guard against shell-not-yet-rendered race |

The immediately previous version is retained in Cloudflare's deployment history for rollback.

## Binding preservation
After each content update, the following bindings remained configured with the same names and types:
- `ADMIN_BOOTSTRAP_TOKEN` — `secret_text`
- `APP_NAME` — `plain_text`
- `APP_ORIGIN` — `plain_text`
- `ASSETS` — `assets`
- `CODE_PEPPER` — `secret_text`
- `DB` — `d1`
- `KV` — `kv_namespace`

Secret values were not read or changed. DNS, custom domain mappings, D1 schema/data and paid resources were not modified.

## Test evidence
- Public `/api/health` continued to return `status=ok` and `db=ok`.
- Chromium confirmed the FILE React root, tools listing and PDF tool route load without React page errors in prior runs.
- A previous mobile run exposed the inner-shell mismatch; the shell selector fix caused the sidebar and toggle to appear with a full-height 844px panel at 390px viewport width.
- Final post-guard Chromium verification **passed** in GitHub Actions run `52535254638` (commit `683f98e1`). It verified homepage and D1 health, FILE startup with Service Worker allowed and blocked, the 590-tool listing, the Merge PDF page and file input, QUBIRA black/sky theme, and the mobile sidebar at 390×844 with no horizontal overflow. After opening, its bounds were x=130..390 and y=0..844 (260×844 px); no page errors occurred. The earlier CI failure was a double-escaped whitespace regex in the CSP test parser and was corrected.
- Browser-tool static fetches may show the app's pre-render fallback; the end-to-end Chromium journey is the authoritative check for client-side React execution.

## Rollback
If the current shell update fails its post-deployment browser gate, restore the immediately previous known-good Worker version from Cloudflare deployments. Do not alter DNS or bindings during rollback. Re-run the root health check, /tools boot, tools listing, PDF tool route and mobile viewport test after any rollback.
