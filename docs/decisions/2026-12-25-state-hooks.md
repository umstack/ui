# State & browser capability hooks (`state-hooks`)

Date: 2026-12-25

## Decision

Implement all 20 items of the `state-hooks` group (items 619–624, 628–630, 638–648) as zero-dependency, SSR-safe controllers in `@umstack/core` with matching `use*` hooks in `@umstack/react`, `@umstack/remix`, `@umstack/vue`, `@umstack/svelte`, `@umstack/solid`, and `inject*` functions in `@umstack/angular`.

## Reasoning and key boundaries

- **Shared controller pattern:** Every primitive exposes `getSnapshot()`, `subscribe(listener)`, and `dispose()` (plus focused action methods). Adapters only bind lifecycle, reactivity, and teardown without duplicating state machines or browser quirks.
- **Form draft privacy and resilience (620):** `extractSafeFormValues` and `sanitizeFormDraft` always omit passwords, files, every `cc-*` field, one-time codes, `[data-draft-ignore]`, hidden inputs, and names that look secret. Names are split into words, so `csrfToken` and `card_number` are found and `spinner` is not. `includeFields` is the only way to let a hidden or suspicious name in, because a wrongly skipped field is a small loss and a stored token is not. Drafts expire after 7 days by default, `scope` separates users and records, and an offered draft is not overwritten by new typing. Storage failures are reported as `'full'` or `'blocked'` without throwing.
- **Single-flight action and flicker-free loading (621, 622):** `AsyncActionController` drops overlapping calls while busy and guards against stale/late promise settlements after `cancel()`, `reset()`, or `dispose()` via monotonic run tokens and an `AbortController`. `DelayedLoadingController` defers visibility by `delayMs` and holds visible state for at least `minDurationMs`, cancelling pending hides if loading resumes mid-grace-period.
- **URL table state validation (624):** wrong page numbers, unknown columns, directions, and filters fall back to the defaults, and unrelated parameters and `history.state` stay. A switched-off default sort or filter is written as an empty parameter, because leaving it out would bring the default back on reload. `syncFromLocation()` exists because routers change the address without `popstate`.
- **Honest browser capability reporting (628, 638, 643, 647, 648):**
  - `NetworkStatusController` reports `quality: 'unknown'` and `connectionSupported: false` when `navigator.connection` is absent (Safari, Firefox) rather than fabricating speed estimates.
  - `CountdownTimerController` computes remaining time from wall-clock `targetTime - now()` and re-syncs on `visibilitychange` so device sleep never skews the timer.
  - `CrossTabStateController` uses `BroadcastChannel` with initial `sync-request`/`sync-response`, falling back to `localStorage` `storage` events and a same-tab bus (complementing `createStoredPreference` which persists preferences to `localStorage`). Messages carry the sender and the time of the write: the latest write wins, and a received value is never sent on, so tabs cannot loop.
  - `PrintSectionController` hides the rest of the page via `@media print` and restores it on `afterprint` or on the first user action. Restoring right after `print()` was wrong: some mobile browsers return before they draw the pages.
  - `SpeechSynthesisController` matches voices by BCP 47 tag (exact then primary subtag) and returns `null` rather than reading in a wrong language, reporting `'unavailable'` when the API is absent.
  - `DictationController` exposes `onDevice` and `processingLocation` and refuses to open the microphone unless recognition is confirmed on the device or the caller records the person's consent. The shown location belongs to the running recording, not to a later check. Withdrawing consent, or switching `onDeviceOnly` on, aborts a recording that uses a server. `start()` needs a user action.
- **Single-lookup/no-churn object URLs (646):** `ObjectUrlController` and `ObjectUrlPool` keep existing URLs for unchanged references and always revoke replaced or disposed URLs.

- **Leaving with unsaved text (619):** a confirmed link click is repeated instead of setting `location`, so the application's router stays in charge.
- **Browser state after the first render:** every adapter reads the browser only after the first render, so server HTML and hydration agree.
- **One entry point:** all hooks stay in `./hooks`. Production builds of an application with one hook were measured in all six adapters (1.0 kB for `useNetworkStatus`, about 2 kB for dictation, 20-22 kB for all, gzip), so separate entry points would add names without saving bytes.

## Verification limits

- Core unit tests and the shared cross-adapter `stateHooksContract` verify all 20 hooks under jsdom with fake timers and SSR/no-DOM stubs across all six framework adapters.
- Not checked in a real browser: the native close-page question, sleep and wake, messages between real tabs, full screen, the print dialog (above all on iOS), the share menu, voices, and the microphone. `e2e/state-hooks.spec.ts` and the visual scene exist but were not run.
