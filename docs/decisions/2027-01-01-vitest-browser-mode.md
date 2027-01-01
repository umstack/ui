# Vitest Browser Mode for what jsdom cannot prove

Date: 2027-01-01

## Decision

The owner decided to use [Vitest Browser Mode](https://vitest.dev/guide/browser/) for component behavior that jsdom cannot
prove: focus, keyboard, native dialogs and popovers, layout, scrolling, and real form submission and reset.

- Pure logic stays in jsdom or Node, and `pnpm test` never starts a browser. The browser tests have their own command,
  `pnpm test:browser`.
- One configuration, `packages/core/vitest.browser.config.ts`, reuses the Vitest configuration of each adapter. One
  contract in `packages/core/test-support` runs against all seven adapters on the documented examples.
- The only new dependency is `@vitest/browser-playwright`, with the version of Vitest.
- Playwright in `e2e/` stays for whole pages, the playground and visual tests.
- A browser test replaces a jsdom test only when that one faked a browser feature and the browser test proves it better.

## Why

jsdom dispatches `reset` from a script. When a person presses a reset button, the browser runs microtasks between two
listeners and before it resets the controls. Components of all seven adapters restored their value in a microtask, so they
ignored an application that cancelled the reset, and some read the old value. Every jsdom test passed.

## Browsers

CI runs headless Chromium, which it installs for Playwright anyway. `UMSTACK_BROWSERS=firefox pnpm test:browser` runs another
one (`chromium`, `firefox`, `webkit`, separated by commas) after `pnpm exec playwright install firefox webkit`.
