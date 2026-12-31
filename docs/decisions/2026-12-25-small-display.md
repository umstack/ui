# Small-display components and shared relative-time helper

Date: 2026-12-25

## Decision

Implemented group `small-display` (items 550–554, 561, 563, 564, 566, 567) across `@umstack/core`, all seven adapters (`web`, `react`, `vue`, `svelte`, `solid`, `angular`, `remix`), playground demos, generated guides, E2E specs, and a visual scene.

### Component boundaries and subpaths

- **`RelativeTime` (550, `./relative-time`):** Owns the shared `packages/core/src/relative-time.ts` helper (`parseTimestamp`, `selectRelativeTimeUnit`, `formatRelativeTime`, `RelativeTimeController`) using `Intl.RelativeTimeFormat` and `Intl.DateTimeFormat` directly. Renders a focusable native `<time>` element with an exact-date tooltip (`role="tooltip"`, `aria-describedby`, Escape-dismissible per WCAG 1.4.13) and resyncs on `visibilitychange`.
- **`Countdown` (551, `./countdown`):** Uses wall-clock diffs (`Math.ceil` on remaining seconds so incomplete deadlines never show `00:00`), recovers accurately after device sleep on `visibilitychange`, uses `Intl.PluralRules` directly for default unit wording, supports custom pluralizer callbacks for Ukrainian, and announces completion once via a polite live region rather than every second.
- **`CountUp` (552, `./count-up`):** Animates via `requestAnimationFrame` when motion is allowed, and stays completely still (zero animation frames) whenever `prefers-reduced-motion: reduce` or `disableAnimation` is active, including mid-flight media-query toggles.
- **`Meter` (553, `./meter`):** Wraps a native `<meter>` element (`min`, `max`, `low`, `high`, `optimum`) following the HTML Living Standard optimum-region algorithm for automatic `success`/`warning`/`danger` colors while restoring native `<meter>` rendering under `forced-colors: active`.
- **`StatusDot` (554, `./status-dot`):** Pairs every status tone with a distinct geometric shape (`solid`, `ring`, `bar`, `diamond`, `triangle`, `check`, `cross`, `info`) and a guaranteed non-empty text fallback so status is never conveyed by color alone.
- **`ReactionBar` (561, `./reaction-bar`):** Shared `ReactionBarController` manages toggle buttons (`aria-pressed`), RTL arrow navigation via `inlineArrowStep`, an accessible add-reaction picker with `observeInteractOutside` and Escape focus return, controlled/uncontrolled state, and polite live announcements using `Intl.PluralRules`.
- **`ResultPage` (563) and `ErrorPage` (564) (`./result-page`):** Share `packages/core/src/result-page.ts` and `result-page.css` so they share styling without cross-subpath bundle loading. `ResultPage` covers `success`, `error`, `waiting`, `warning`, and `info`; `ErrorPage` provides built-in `403`, `404`, `500`, and `offline` presets with optional `referenceId` and localized `labels`.
- **`SettingsList` (566, `./settings-list`):** Shared `SettingsListController` renders semantic list rows with label, description, display value (`value` or `checkedValue`/`uncheckedValue`), and native `<input type="checkbox" role="switch">` controls supporting HTML form submission, native form reset, `readOnly` guards, and controlled/uncontrolled ownership.
- **`Watermark` (567, `./watermark`):** Generates an XML-escaped staggered SVG tile applied via CSS `mask-image` + `var(--um-foreground)` so it adapts automatically to light/dark themes and `forced-colors` without `<canvas>`, stays `aria-hidden` and `pointer-events: none`, and optionally restores removed overlays via `MutationObserver` (`protect`).

## Decisions after the review (2026-12-25)

These replace the statements above where they differ.

- **Real markup for `ReactionBar` and `SettingsList`.** The first version filled an empty element from a core controller,
  as DiffViewer does, so the server sent nothing and every update replaced the focused button. TransferList, named as the
  model, does not work that way: it has a state with a `view`, and every adapter renders that view. Both components now do
  the same (`ReactionBarState`, `SettingsListState`), so the server HTML holds the settings and the reactions.
- **The first render does not read the machine.** The server and the browser can differ in clock, time zone and language.
  `initialRelativeTime` writes the exact date in UTC and `initialCountdown` writes dashes, unless `now` is given; the live
  value follows on mount. Numbers and dates use `en-US` unless `locale` is set.
- **The exact date is said once.** With the tooltip there is no `title`. `RelativeTime` stays a tab stop, because the
  owner asked for the exact date on focus. In a long table `disableTooltip` removes the tab stop and keeps the date as a
  `title`.
- **Texts are props with English defaults,** as in the rest of the library. `Countdown` takes unit words from `Intl`, so
  their plural forms are right in every language. For `ReactionBar` the application translates `labels`; `formatPlural`
  from the languages group helps with that.
- **A watermark is not a security feature.** `protect` puts back an overlay that a script removed or hid, at most ten
  times a second. Whoever controls the browser can stop it. Content that must carry a mark needs it in the file itself.
- **A reaction is announced after the owner accepts it,** so a rejected change is not reported as done.
- **`ResultPage` and `ErrorPage`** got `focusTitle`, and the offline page `onReconnect`. The browser only knows that a
  network is there, so the handler should repeat the request.

## Reasoning and boundaries

- **No new runtime dependencies:** formatting, plural forms and SVG use standard Web and ECMAScript APIs.
- `styleFormat` is the name of the wording option of `RelativeTime` in every adapter, because `style` is taken by HTML.
- An uncontrolled reset of a form does not call the change callbacks, as in TransferList.

## Verification limits

- Real browser layout, focus-revealed tooltip geometry, pointer pass-through, and visual screenshot rendering were not executed locally because browser/Playwright/visual runs require explicit owner approval. Playwright specs (`e2e/small-display.spec.ts`) and a visual scene (`playground/visual/scenes/small-display.tsx`) were authored for CI and later browser runs.
- `scripts/bench/bundle-sizes.json` was intentionally left unmodified for the integration step per shared brief rules.
