# QUBERA / NOVA — Design agent instructions based on Kumo

This is the working design prompt for NOVA frontend agents. It adapts Cloudflare's public Kumo design guidance; it is not a private Cloudflare prompt and does not copy Cloudflare's brand identity.

## Public upstream source

- Official Kumo design skill: https://kumo-ui.com/skill/
- Install the upstream skill in an agent workspace: `npx skills add cloudflare/kumo@kumo-design`
- Kumo source: https://github.com/cloudflare/kumo
- Component docs: https://kumo-ui.com/
- Package: `@cloudflare/kumo@2.22.0`
- License: MIT; retain Cloudflare's copyright and license notices.

## Mandatory visual rules

1. Use 14px for body copy, buttons, data labels, and interactive content. Reserve 16px+ for headings and subheadings.
2. Write headings in sentence case. Keep product names in their approved casing: QUBERA, NOVA, NOVA FILE, NOVA DATABASE, NOVA AI, NOVA CLOUD, NOVA SECURITY.
3. Do not alter letter spacing with `tracking-*` utilities.
4. Use `font-semibold` for headings and `font-medium` for emphasized inline text; avoid `font-bold`.
5. Keep related labels and descriptions close together; align spacing optically with text line height.
6. Hover color changes should be immediate; do not add slow color transitions to fast interactions.
7. Do not combine a visible border with a drop shadow. Use a semantic ring/border token for crisp edges.
8. Keep nested border radii concentric: outer radius = inner radius + the gap between them.
9. Align inline icons with the first text line; use consistent icon sizing and optical centering.
10. Render inline monospace text slightly smaller than surrounding prose.
11. Separate sticky headers and toolbars from content with a crisp semantic border.
12. During collapsible animations, preserve the content's layout size until the close transition finishes.
13. Do not stack Kumo `LayerCard` components vertically as nested surfaces; use one card with sections or a table/list.
14. Keep dialog components mounted and control their visibility through their `open` prop so animations and focus management work correctly.

## Kumo implementation rules

- Prefer official Kumo components and blocks over hand-built replacements.
- Use semantic tokens such as `bg-kumo-base`, `bg-kumo-elevated`, `bg-kumo-recessed`, `text-kumo-default`, `text-kumo-subtle`, `border-kumo-line`, and `ring-kumo-hairline`.
- Do not scatter raw Tailwind colors across components.
- Keep Tailwind v4 scanning configured for `@cloudflare/kumo/dist` and import Kumo styles before `tailwindcss`.
- Synchronize `data-mode="light|dark"` with NOVA's appearance setting.
- Use the Kumo Sidebar for cloud-console navigation and maintain keyboard/mobile behavior.
- Keep app roots isolated so portalled dialogs, menus, popovers, and tooltips stack correctly.
- Prefer granular imports when only a few components are needed.
- Respect reduced motion, visible focus, semantic labels, and accessible names.

## QUBERA / NOVA identity

- Company: QUBERA.
- Flagship product: NOVA.
- Product lockup: NOVA by QUBERA.
- Primary brand: `#F38020`.
- Highlight: `#FFB15A`.
- Dark canvas: `#0B1423`.
- Base surface: `#111F32`.
- Elevated surface: `#172940`.
- Border: `#2B3D53`.
- Main text: `#F7F9FC`.
- Muted text: `#A5B3C4`.

Use Cloudflare Kumo's component behavior and design conventions, not Cloudflare's logo, wordmark, product names, proprietary screenshots, or private source assets. All NOVA icons, copy, branding, and product information must remain original.

## Acceptance criteria

- Build completes from the committed lockfile.
- All primary routes use a coherent NOVA shell and semantic theme.
- Light and dark modes pass contrast checks.
- Sidebar, dialogs, popovers, menus, and forms work by keyboard and touch.
- No UI presents planned features as live services.
- Upstream Kumo attribution and license notices remain available.
