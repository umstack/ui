# Agent instructions for `e2e/`

Read [repository instructions](../AGENTS.md) and [verification notes](../docs/verification.md) first. This directory holds the Chromium Playwright specs exercising the built playground demos and compiled Angular output.

## Layout and patterns to copy

- [playwright.config.ts](../playwright.config.ts): runs Chromium against `pnpm dev` on `http://localhost:3000`.
- `pages/component-preview.ts`: base `ComponentPreview` page object scoping locators to `.preview__mount` and `.showcase__section`. Extend it for new component page objects (copy `pages/modal.ts`).
- Focused interaction spec pattern: `modal.spec.ts` or `pagination.spec.ts`.
- Cross-cutting suites: `accessibility-scan.spec.ts` (axe WCAG A/AA), `accessibility-browser.spec.ts` (keyboard, focus, forced colors, reduced motion), `accessibility-targets.spec.ts`, `accessibility-reflow.spec.ts` and `accessibility-text-spacing.spec.ts` (one test per component page; keep `(#slug)` in the titles, the recorded status reads it), `visual-catalog.spec.ts` (light/dark desktop & mobile containment), `umsystem-style-parity.spec.ts` (computed geometry/colors), `nextui-v2-visual.spec.ts`, and `angular-metadata-visual.spec.ts` (compiled Angular consumer rendering).
- `*-adapter-regressions.spec.ts`: per-framework mounted demo regressions.
- `visual/`: the separate screenshot suite. It has its own config, page and container, and `pnpm test:e2e` does not run it. See [docs/visual-tests.md](../docs/visual-tests.md).

## Traps

- **Run only when explicitly requested:** Do not launch Playwright locally during ordinary changes; CI runs it via `.github/actions/verify/action.yml`.
- **Build workspace packages first:** `pnpm dev` imports emitted package builds. Stale `dist/` causes false failures; run `pnpm build` before requested E2E runs.
- **Scope selectors explicitly:** A page can mount both Web and framework examples (e.g., Web + Remix dialogs). Generic first-element selectors have broken when new demos were added — target explicit section headings or example containers.
- **Visual captures:** Set `UMSTACK_VISUAL_CAPTURES=1` when running `e2e/visual-catalog.spec.ts` to attach preview screenshots to the Playwright report.
- **Do not commit output:** `playwright-report/`, `test-results/`, and `ui-demos/` are ignored artifacts.

## Verification (only when requested)

```sh
pnpm build
pnpm test:e2e
```

Focus a single spec with `pnpm test:e2e e2e/modal.spec.ts`. Keep browser evidence separate from jsdom unit tests in reports.
