# Browser platform features (items 685–694)

Date: 2026-12-25
Branch: `feat/250-browser-features`

## Decision

Implement the mechanisms, fallbacks, proof integrations (2–3 components each), strict CSP check, live playground demos (`#browser-features`), and tests for items 685–694 without rewriting every component stylesheet or open-state handler while 26 sibling groups modify components in parallel. Complete library-wide rollout in a short second pass after waves 1 and 2 merge.

## Browser support & fallback matrix (reviewed Dec 2026)

| Item | Feature | Support status | Proof components / modules | Fallback |
| --- | --- | --- | --- | --- |
| 685 | CSS `@scope` (`CSSScopeRule`) | Baseline Newly Available (Chrome 118+, Safari 17.4+, Firefox 146+) | `card.css`, `alert.css`, `badge.css` (`@scope (.root) to (.root, [data-um-scope-stop])`) | Existing `@layer components` selectors stay intact |
| 686 | Container style queries (`@container style(--um-*)`) | Partial (Chrome 111+, Safari 18+; Firefox incomplete) | `chip.css`, `alert.css`, `badge.css`, `syncContainerStyleFallback()` | Reflects `--um-variant` / `--um-color` onto `data-um-style-*` attributes |
| 687 | CSS Custom Highlight API (`CSS.highlights`) | Baseline (Chrome 105+, Safari 17.2+, Firefox 140+) | `SearchHighlightController`, `search-highlight.css` | Wraps matches in `<mark class="um-search-mark">` via `Text.splitText` (no `innerHTML`) and normalizes text nodes on clear |
| 688 | Invoker Commands (`commandfor` / `command`) | Baseline Newly Available (Chrome 135+, Firefox 144+, Safari 26.2+) | `command-invoker.ts`, `DialogController`, `UmDialogBase` (`um-modal`, `um-drawer`, `um-alert-dialog`) | `connectCommandInvokerFallback()` delegates `button[commandfor][command]` clicks; close button keeps `data-dialog-close` |
| 689 | CSS `:open` pseudo-class | Partial (Chrome 135+, Firefox 139+, Safari 26+) | `accordion.css`, `modal.css`, `select.css` | Forgiving `:is(:open, [open])` and `@supports selector(:open)` preserve `[open]` and `:focus-within` |
| 690 | `ToggleEvent.source` | Partial (Chrome 133+, Firefox 144+, Safari 26+) | `popover-source.ts`, `UmPopover`, `UmDropdown` | `PopoverSourceTracker` tracks `[popovertarget]`/`[commandfor]` activations and `document.activeElement` |
| 691 | Strict CSP & Trusted Types | CSP `style-src` universal; Trusted Types in Chrome & Firefox | `csp.ts`, `scripts/check-csp.mjs`, `scripts/csp-exceptions.json`, `Announcer`, `UmCopyButton`, `UmMoneyField`, `UmSnippet` | DOM `createElementNS` SVG builder (0 unsafe HTML sinks across all packages); `createTrustedHtmlPolicy()` escapes text in fallback |
| 692 | Scoped `CustomElementRegistry` | Experimental (Safari 18.4+, Chromium rolling out, Firefox pending) | `supportsScopedElementRegistries()`, live trial in `playground/src/scoped-registry-trial.ts` | **No library runtime code.** See finding below |
| 693 | Customizable Select (`appearance: base-select`) | Experimental (Chrome 135+; Safari & Firefox pending) | `select.css` (`@supports (appearance: base-select)`), `UmSelect` (`styled-picker`) | Opt-in `data-styled-picker="true"` enhances native `<select>` without altering the OS-picker fallback |
| 694 | View Transition Types | Partial (Chrome 125+, Safari 18.2+; Firefox types rolling out) | `view-transition.ts`, `view-transition.css`, `HistoryDirectionTracker` | `data-um-transition` attribute fallback + instant update when `prefers-reduced-motion: reduce` |

## Item 692 finding: Scoped `CustomElementRegistry`

- **Browser readiness:** Not cross-browser Baseline yet (Firefox lacks `new CustomElementRegistry()` and `attachShadow({ customElementRegistry })`).
- **Library architecture blockers:**
  1. `@umstack/web` custom elements render in **light DOM** so all seven adapters share plain `@umstack/core/css/*` stylesheets. Scoped element registries attach to `ShadowRoot` trees, which would block light-DOM stylesheets unless every element adopts `CSSStyleSheet` instances inside Shadow DOM (changing styling, form association, and `<label for>` contracts).
  2. `packages/web/src/register.ts` currently registers `um-*` tags on the global `customElements` registry as a side effect.
- **Recommendation:** Do **not** ship scoped-registry runtime machinery in `@umstack/web` today. Keep the trial (`playground/src/scoped-registry-trial.ts`) and feature detector (`supportsScopedElementRegistries()`). Revisit once Firefox ships scoped registries by adding an optional `defineUmstackElements(registry)` helper without breaking light-DOM defaults.

## Item 691 CSP audit summary

- Removed all 3 `innerHTML` usages in `packages/web/src/elements/` (`um-copy-button.ts`, `um-money-field.ts`, `um-snippet.ts`) using `createSvgIcon()` (`createElementNS`).
- Removed `region.style.cssText` from `packages/core/src/announcer.ts` in favor of `.um-sr-only` (`a11y.css`) plus a single Constructable Stylesheet (`adoptedStyleSheets`).
- Added `pnpm check:csp` (`scripts/check-csp.mjs` + `scripts/csp-exceptions.json` + `scripts/tests/check-csp.test.mjs`) scanning all `packages/*/src/` files automatically:
  - **0 unsafe HTML / Trusted Types sinks** allowed anywhere (no exceptions permitted).
  - Legacy framework inline-style bindings (278 across 156 files, primarily Angular `host: { style: 'display: contents' }` and dynamic custom properties like `anchor-name`, `--progress-value`, `--slider-percent`, `--toast-duration`) are capped in `scripts/csp-exceptions.json` so no new inline style can enter any package without failing CI.

## Second-pass checklist (after waves 1 & 2 merge)

1. **685 (`@scope`)**: Add `@scope (.root) to (.root, [data-um-scope-stop])` donut rules to container/slot stylesheets that can nest (e.g., `accordion.css`, `tabs.css`, `table.css`, `menu.css`, `listbox.css`, `tree-view.css`, `chat-message.css`, and new layout/overlay components from waves 1 & 2). Keep baseline `@layer components` selectors intact until older browser support drops.
2. **686 (container style queries)**: Extend `@container style(--um-variant / --um-color)` + `[data-um-style-*]` fallback rules to `button.css`, `banner.css`, `input.css`, `select.css`, and wave 1–2 form/display components that accept `variant`/`color`.
3. **687 (custom highlights)**: Wire optional `SearchHighlightController` highlighting into `CommandPalette`, `Autocomplete`, `TreeView`, `Table` search, and wave 2 `LogViewer`/`JsonViewer`.
4. **688 (`commandfor`/`command`)**: Expose `dialogId` prop on React/Vue/Svelte/Solid/Angular/Remix `Modal`, `Drawer`, `AlertDialog`, and wave 2 overlays so consumers can attach `<button commandfor="..." command="show-modal">` declaratively in every framework.
5. **689 (`:open`)**: Audit remaining `[open]` selectors in `drawer.css`, `alert-dialog.css`, `sidebar-nav.css`, `command-palette.css`, and wave 2 overlays and upgrade to `:is(:open, [open])` (keeping `:not([open])` guarded).
6. **690 (`ToggleEvent.source`)**: Expose `source` in framework `Popover`, `Dropdown`, `TreeSelect`, and wave 2 popover callbacks when opening/closing.
7. **691 (strict CSP)**: Burn down `scripts/csp-exceptions.json` in priority order:
   - Replace Angular `host: { style: 'display: contents' }` with `:host { display: contents }` in component styles.
   - Replace remaining framework `style={{ '--prop': val }}` bindings with CSSOM `setProperty` (or typed CSS `attr()` once Baseline).
   - Run `pnpm check:csp` after each batch to prune stale entries from `scripts/csp-exceptions.json`.
8. **693 (`appearance: base-select`)**: Expose `styledPicker` prop across React/Vue/Svelte/Solid/Angular/Remix `Select` once Safari and Firefox ship `appearance: base-select`, and evaluate promoting it from opt-in to default.
9. **694 (View Transition Types)**: Wire `HistoryDirectionTracker` + `runViewTransition` into app-shell navigation components from wave 2 (`AppFrame`, `BottomTabs`, multi-step wizard) and verify in Chromium E2E.

## Verification boundaries

- Unit tests (`packages/core`, `packages/web`, `scripts`, `playground`) verify both native and fallback code paths in Node/jsdom.
- `e2e/browser-features.spec.ts` and `playground/visual/scenes/browser-features.tsx` were written but **not executed** because browser/Playwright and visual runs require explicit owner approval. Real browser `@scope`, `@container style(...)`, `CSS.highlights`, `commandfor`, `:open`, `ToggleEvent.source`, `appearance: base-select`, and `startViewTransition` rendering remain unverified in a live browser until that run.
