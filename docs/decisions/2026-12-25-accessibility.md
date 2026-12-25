# Accessibility checks, keyboard tables, and truthful component status (items 650-663)

Date: 2026-12-25

## Decision

Implement the accessibility group (items 650–663) with registry-driven automated checks, core accessibility utilities, playground component-page keyboard tables and status tables, browser/visual Playwright specs (written but not run yet), and manual device test scripts with an unfilled results ledger.

- **Core utilities (`@umstack/core`):**
  - `Announcer` (item 658) now supports rate-limiting via `minInterval` and `assertiveMinInterval` (timer-based cooldown coalescing rapid bursts into one trailing message, defaulting to `0` so existing discrete-action contracts like Kanban and TransferList keep their 100ms response) along with `{ immediate: true }` and `clear()`.
  - `normalizeAccessibleText`, `checkLabelInName`, and `labelInNameMatches` (item 656) provide WCAG 2.5.3 visible-label-in-spoken-name checks across Latin and Ukrainian text.
  - `formatErrorMessage` and `checkErrorMessage` (item 659) standardize plain-language errors (what is wrong and how to fix it). `CheckboxGroupState` now uses `"This selection is not valid. Choose a different option."` instead of `"Invalid selection."`.
- **Centralized exceptions (`docs/accessibility/exceptions.json`):** Every automated check reads exceptions from one file rather than weakening assertions. Legacy error strings pinned by existing tests, 2D-scroll reflow components (`table`, `diff-viewer`, `kanban`), and virtualized row heights are listed there with reasons.
- **Automated static and jsdom checks:**
  - `scripts/check-drag-alternatives.mjs` + `packages/core/src/__tests__/drag-alternatives.test.ts` (item 657) scan all `packages/*/src/` files for dragging handlers and prove single-pointer alternatives for Kanban, Carousel, FileUpload, SignaturePad, and FileViewer.
  - `scripts/check-error-messages.mjs` (item 659) audits default error strings in `packages/core/src/`.
  - `playground/src/accessibility-audit.ts` + `playground/tests/accessibility-audit.test.mjs` (items 656, 663) verify headings, unique page landmarks, and label-in-name across playground shell views and every registry entry in jsdom. This caught and fixed a real label-in-name bug on the English playground RTL button (`"RTL"` vs `"Right-to-left preview (RTL)"`).
- **Playground component pages (`playground/src/views/component-page.ts`):**
  - **Keyboard table (item 655):** `playground/src/accessibility-keyboard.ts` documents keyboard shortcuts for every component in the registry (English + Ukrainian, with RTL arrow notes) and falls back cleanly for newly added components.
  - **Truthful accessibility status (item 662):** `playground/src/accessibility-status.ts` reads `playground/src/accessibility-evidence.json` (generated from real test files and `docs/accessibility/manual-results.json` by `scripts/generate-a11y-evidence.mjs`). Unrun browser, visual, and real-device checks explicitly display `"Not checked"`.
- **Browser and visual Playwright specs (written, not run):**
  - `e2e/accessibility-targets.spec.ts` (650), `e2e/accessibility-reflow.spec.ts` (651), `e2e/accessibility-text-spacing.spec.ts` (652), `e2e/accessibility-label-in-name.spec.ts` (656), and `e2e/accessibility-landmarks.spec.ts` (663) iterate over `registry` dynamically and share pure evaluation helpers in `e2e/accessibility-checks.ts` (unit-tested in `scripts/tests/accessibility-checks.test.mjs`).
  - `playwright.visual-a11y.config.ts` and `e2e/visual/accessibility.visual.ts` (items 653–654, invoked via `pnpm test:visual:a11y`) cover every scene in `playground/visual/scenes/` under `forced-colors: active` and `prefers-reduced-motion: reduce` (with `animations: 'allow'` plus computed animation assertions so CSS itself must stop motion).
- **Manual device scripts (items 660–661):**
  - `docs/accessibility/voice-control.md` (Windows Voice Access & macOS Voice Control) and `docs/accessibility/switch-control.md` (iOS Switch Control & Android Switch Access) provide concise ~15-minute test checklists pointing to `docs/accessibility/manual-results.json`, which starts empty with zero fabricated results.

## Reasoning and boundaries

- **Separate visual config for items 653–654:** Existing `e2e/visual/components.visual.ts` enforces committed baselines and a 5 MB size budget for `light` and `dark`. Keeping `forced-colors` and `reduced-motion` in `playwright.visual-a11y.config.ts` avoids breaking existing visual baselines before the owner authorizes container runs, and allows `animations: 'allow'` specifically for reduced-motion verification.
- **Evidence generation rather than hand-maintained status flags:** Generating `playground/src/accessibility-evidence.json` from real test files and `manual-results.json` (verified by `scripts/tests/a11y-evidence.test.mjs`) prevents status drift and keeps `"Not checked"` honest.
- **Second pass after waves 1–2 merge:** All Playwright specs, drag/error scanners, and playground status pages already discover new components automatically from `registry`, `packages/*/src/`, and `playground/visual/scenes/`. On the second pass after waves 1–2 merge into `merge/umstack-250`, add explicit keyboard table entries in `playground/src/accessibility-keyboard.ts` for newly added components, re-run `node scripts/generate-a11y-evidence.mjs`, and verify drag/error scanners against the new packages.

## Verification

- Verified with Vitest (`@umstack/core`, `@umstack/web`, `@umstack/mcp`), Node test suites (`playground/tests/*.test.mjs`, `scripts/tests/*.test.mjs`), full workspace build, full typecheck, Oxlint, Knip (`check:unused`), `pnpm docs:components --check`, `pnpm check:direction`, and `pnpm size`.
- Intentional break-and-restore checks confirmed that tests fail when core announcer throttling, label-in-name matching, plain error validation, drag-alternative scanning, or heading/landmark auditing is broken.
- **Not run:** Playwright browser specs (650, 651, 652, 656, 663), container visual specs (653, 654), and real-device voice/switch tests (660, 661) were not executed because browser/visual runs require owner permission and real-device tests require a human tester.
