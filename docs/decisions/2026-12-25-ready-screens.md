# Ready screens in the playground (items 695–707)

Date: 2026-12-25

## Decision

Items 695–707 are complete, copyable example screens composed exclusively from existing umstack components — not new library components. All 13 screens live in a dedicated **Screens** (`Екрани`) category in the playground catalog so they are searchable in English and Ukrainian, reachable by direct hash URL (`#screen-*`), and automatically covered by the playground's width/RTL/theme toolbar and catalog tests.

Each screen ships:

1. **Shared invented data and pure logic** ([playground/src/ready-screens-data.ts](../../playground/src/ready-screens-data.ts)) with full English and Ukrainian copy, fictional RFC 2606 `@northstar.example` addresses, and zero external form submission (`event.preventDefault()` on every form).
2. **Responsive phone-and-desktop CSS** ([playground/src/ready-screens.css](../../playground/src/ready-screens.css)) using container queries, fluid auto-fit grids (`minmax(min(100%, ...), 1fr)`), logical RTL properties only, `--um-*` design tokens, and dedicated `@media print` rules for item 706 (`#screen-report`).
3. **Live interactive execution in all 7 frameworks** (`Web Components`, `Remix`, `React`, `Vue`, `Svelte`, `Solid`, `Angular`) via a unified framework + view-state (`ready` / `empty` / `loading` / `error`) switcher in [playground/src/ready-screens-previews.ts](../../playground/src/ready-screens-previews.ts). Web Components mount synchronously so initial load and catalog checks have zero async flicker; the other six framework renderers lazy-load on demand with stale-load cancellation, error/retry UI, and clean disposal.
4. **Copyable code examples in all 7 frameworks** ([playground/src/ready-screens-guides.ts](../../playground/src/ready-screens-guides.ts)) wired into [playground/src/component-guide-loader.ts](../../playground/src/component-guide-loader.ts) so the playground's Example tabs display real, verified `@umstack/<framework>` snippets for every screen without adding fake component docs under `docs/components/`.
5. **Angular JIT compatibility**: [playground/src/angular-ready-screens.ts](../../playground/src/angular-ready-screens.ts) uses `Component({...})(Class)`, `keepWebElementsOut(app.injector)`, signal configuration (`configure(slug, options)`), and `<p role="status">` instead of `<output>` inside forms so it mounts cleanly in both Vite and Node/jsdom without AOT compilation.

## Affected boundaries

- Only `playground/`, `e2e/ready-screens.spec.ts`, and `docs/decisions/2026-12-25-ready-screens.md` are modified.
- No public package under `packages/` changed, so no changeset is required.
- Merge-conflict footprint in shared playground files is kept to one appended block each in `registry.ts`, `catalog-uk.ts`, `previews.ts`, `component-docs.ts`, and `component-guide-loader.ts`.

## Second pass (components from other groups)

Because all 27 groups ran in parallel, each screen uses components already in `merge/umstack-250`. Once waves 1–2 merge, these upgrades will make the screens even more idiomatic:

| Item | Screen | Current workaround | Better component(s) from other groups |
| --- | --- | --- | --- |
| 695 | `#screen-auth` | Native `<input type="password">` with rule validation | Password field with show button and clear rules (509), Consent field (532) |
| 696 | `#screen-list` | Plain `<input type="search">` + `<select>` filters + HTML `<table>` | Filter builder (520), table URL state hook (624), bulk selection action bar (591), multi-row Shift selection (625) |
| 697 | `#screen-detail` | Custom tab buttons + header bar + `Timeline` | Page header component (587), Comment thread with replies & resolved (560), Activity feed grouping (562), Relative time (550) |
| 698 | `#screen-settings` | Local dirty check + status `Chip` + native `<select>` timezone | "You have unsaved changes" bar (592), Time zone picker (523), Unsaved-form warning hook (619), Settings list rows (566) |
| 699 | `#screen-members` | Single email `<input>` + pending invite list | Tag input for bulk email invites (501), Inline "Are you sure?" popover for revoke/remove (594), Org/account switcher (589) |
| 700 | `#screen-approvals` | Two-column split grid (`rs-split`) + `KeyValue` + buttons | Two columns that become tabs on a phone (614), Status dot with text (554), Side non-blocking inspector panel (596) |
| 701 | `#screen-dashboard` | `Stat` + `LineChart` + `BarChart` + `DonutChart` | Stacked/grouped bars (568), Area chart (569), Target line (571), Compare with previous period (581), Export chart as PNG/CSV (579) |
| 702 | `#screen-chat` | `ChatMessageList` + `ChatMessage` with cited sources + plain `<p>` | Safe Markdown viewer (547), Code block with syntax colours (546), Reaction bar (561) |
| 703 | `#screen-files` | `TreeView` + `Upload` + file list + `KeyValue` | Drop files anywhere on page hook (636), Storage usage meter (553), Image gallery preview (556), File viewer integration |
| 704 | `#screen-notifications` | Table matrix of `Switch` controls + digest `<select>` | Settings list rows (566), Notification centre preview (590), Working-hours / quiet-hours editor (507) |
| 705 | `#screen-audit-log` | Search + severity `<select>` + `KeyValue` + `CopyButton` CSV/JSON | Log viewer with levels/follow (545), JSON collapsible viewer (544), Filter builder (520), Relative time (550) |
| 706 | `#screen-report` | `@media print` CSS + `window.print()` + `Stat` + `BarChart` | Print-one-part-of-page hook (644), Comparison table (542), Export chart as PNG/CSV (579) |
| 707 | `#screen-onboarding` | `Progress` + `Checkbox` list + completion `Alert` | Result page for completion celebration (563), Empty-state illustrations in theme colours (681), Confetti/reduced-motion check (654) |

## Verification limits

- Static checks (`tsc`, `tsc -p visual`, `svelte-check`, Vite build, `oxlint`, `knip`, `docs:components --check`, `check:direction`) and Node/jsdom unit + live-mount tests (Web Components, Vue, Angular, preview harness, and all 7 framework copyable guides) were run and passed.
- Playwright (`e2e/ready-screens.spec.ts`) and visual regression scenes (`playground/visual/scenes/ready-screens.tsx`) were written and typechecked, but **not executed in a browser** because browser/Playwright/visual runs are deferred until owner approval.
- Live runtime execution in React, Remix, Svelte, and Solid was verified via TypeScript, Svelte-check, and Vite production bundling; interactive DOM execution of those four runtimes inside a real browser remains covered by `e2e/ready-screens.spec.ts`.
