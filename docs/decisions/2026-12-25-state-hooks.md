# State & browser capability hooks (`state-hooks`)

Date: 2026-12-25

## Decision

Implement all 20 items of the `state-hooks` group (items 619–624, 628–630, 638–648) as zero-dependency, SSR-safe controllers in `@umstack/core` with matching `use*` hooks in `@umstack/react`, `@umstack/remix`, `@umstack/vue`, `@umstack/svelte`, `@umstack/solid`, and `inject*` functions in `@umstack/angular`.

## Reasoning and key boundaries

- **Shared controller pattern:** Every primitive exposes `getSnapshot()`, `subscribe(listener)`, and `dispose()` (plus focused action methods). Adapters only bind lifecycle, reactivity, and teardown without duplicating state machines or browser quirks.
- **Form draft privacy and resilience (620):** `extractSafeFormValues` and `sanitizeFormDraft` unconditionally omit `<input type="password">`, `<input type="file">`, sensitive `autocomplete` tokens (`current-password`, `new-password`, `one-time-code`, `cc-csc`), `[data-draft-ignore]`, and `File`/`FileList`/`Blob` values. Storage failures distinguish `'full'` (`QuotaExceededError`) from `'blocked'` (`SecurityError`) without throwing.
- **Single-flight action and flicker-free loading (621, 622):** `AsyncActionController` drops overlapping calls while busy and guards against stale/late promise settlements after `cancel()`, `reset()`, or `dispose()` via monotonic run tokens and an `AbortController`. `DelayedLoadingController` defers visibility by `delayMs` and holds visible state for at least `minDurationMs`, cancelling pending hides if loading resumes mid-grace-period.
- **URL table state validation (624):** `parseTableUrlState` rejects non-integer/out-of-range `page`/`pageSize`, unknown `sort` columns, invalid `dir`, and disallowed filters, falling back to schema defaults while `serializeTableUrlState` preserves unrelated query parameters.
- **Honest browser capability reporting (628, 638, 643, 647, 648):**
  - `NetworkStatusController` reports `quality: 'unknown'` and `connectionSupported: false` when `navigator.connection` is absent (Safari, Firefox) rather than fabricating speed estimates.
  - `CountdownController` computes remaining time from wall-clock `targetTime - now()` and re-syncs on `visibilitychange` so device sleep never skews the timer.
  - `CrossTabStateController` uses `BroadcastChannel` with initial `sync-request`/`sync-response`, falling back to `localStorage` `storage` events and a same-tab bus (complementing `createStoredPreference` which persists preferences to `localStorage`).
  - `PrintSectionController` hides non-ancestor siblings via `@media print` and restores attributes/title on `afterprint` + microtask cleanup without cloning canvas/form DOM.
  - `SpeechSynthesisController` matches voices by BCP 47 tag (exact then primary subtag) and returns `null` rather than reading in a wrong language, reporting `'unavailable'` when the API is absent.
  - `DictationController` exposes `onDevice` and `processingLocation` (`'on-device' | 'cloud' | 'unknown'`) and refuses to start microphone capture unless `onDevice` is confirmed or the caller explicitly records user disclosure (`acknowledgeDisclosure()`), supporting `onDeviceOnly: true`.
- **Single-lookup/no-churn object URLs (646):** `ObjectUrlController` and `ObjectUrlPool` keep existing URLs for unchanged references and always revoke replaced or disposed URLs.

## Verification limits

- Core unit tests and the shared cross-adapter `stateHooksContract` verify all 20 hooks under jsdom with fake timers and SSR/no-DOM stubs across all six framework adapters.
- Browser-only behaviors (real `beforeunload` native prompt UI, OS sleep resume, native `BroadcastChannel` across tabs, native Fullscreen top-layer, real `window.print()` preview, OS speech voices, and microphone dictation) are covered by unit mocks and `e2e/state-hooks.spec.ts` / `playground/visual/scenes/state-hooks.tsx`; Playwright and visual suites were written but not executed here per repository policy until owner approval.
