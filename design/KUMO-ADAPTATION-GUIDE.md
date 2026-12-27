# NOVA Kumo adaptation guide

This guide adapts the public Cloudflare Kumo design-system conventions for QUBERA/NOVA. It is not a copy of Cloudflare's private prompts or brand identity.

## Upstream source and version

- Repository: https://github.com/cloudflare/kumo
- Package: `@cloudflare/kumo`
- Integrated version: `2.22.0`
- Documentation: https://kumo-ui.com/
- License: MIT; retain upstream notices as recorded in `licenses/KUMO-NOTICE.md`.
- Upstream developer guidance: [Kumo AGENTS.md](https://github.com/cloudflare/kumo/blob/main/AGENTS.md).
- Public Kumo design skill: [kumo-ui.com/skill](https://kumo-ui.com/skill/); the NOVA-adapted agent prompt is `design/KUMO-DESIGN-AGENT-PROMPT.md`.

## Rules adopted in NOVA

1. Prefer Kumo's accessible, prebuilt React components over recreating controls.
2. Use semantic Kumo tokens for component surfaces, text, focus, borders, and status. Do not scatter raw colors through component code.
3. Use `data-mode="light|dark"` to keep Kumo components in sync with NOVA's saved appearance mode.
4. Import Kumo's Tailwind stylesheet before `tailwindcss` and include the package's `dist` files in Tailwind v4 scanning.
5. Keep the app root isolated so portalled dialogs, menus, tooltips, and popovers render above the NOVA shell.
6. Preserve keyboard navigation, focus management, ARIA semantics, and reduced-motion behavior.
7. Use granular package imports when a page only needs one or two components.
8. Keep application-specific compositions and all QUBERA branding in NOVA source, not in a modified copy of upstream Kumo.
9. Keep all upstream attribution and license notices. Do not ship Cloudflare logos or use Cloudflare marks as NOVA's logo.
10. Adopt incrementally: build and visually verify each module before replacing existing controls.

## NOVA semantic palette

| Role | Value |
|---|---|
| Brand primary | `#F38020` |
| Brand highlight | `#FFB15A` |
| Canvas dark | `#0B1423` |
| Base dark | `#111F32` |
| Elevated dark | `#172940` |
| Hairline dark | `#2B3D53` |
| Primary text dark | `#F7F9FC` |
| Muted text dark | `#A5B3C4` |

Light-mode equivalents are defined alongside the dark tokens in `src/index.css`.

## Current integration surface

- Dependency and peer icon package: `package.json`
- Kumo/Tailwind import order and NOVA token overrides: `src/index.css`
- Appearance mode synchronization and portal isolation: `src/main.tsx`
- Live component demonstration route: `src/pages/DesignSystem.tsx`
- Route registration: `src/App.tsx`
- Settings entry point: `src/pages/Settings.tsx`

## First-stage acceptance

- `npm ci` completes with the committed lockfile.
- The actual React entry is built using `cp openfile.html index.html && npm run build:pages`.
- `/design-system` loads the Kumo button, badge, input, and layered card components.
- Light and dark modes both preserve contrast and NOVA branding.
- Dialog/menu/popover portals are not obscured by sticky shell elements.
- No Cloudflare logo or Cloudflare-only brand mark is presented as NOVA.
