# 2026-12-24: Solid 2 and Angular 22 overlays, toast queue, stored preferences, form parity, and adapter performance

## Context

Following the React overlay/toast/stored-preference audit (`2026-12-24-react-overlays-and-toast-queue.md`), a full audit of `@umstack/solid` and `@umstack/angular` confirmed the same overlay, toast, and form defects plus missing queue and stored-preference APIs:

1. Controlled `Dropdown` and `Popover` rendered `popover="manual"` without `controlledDismiss` (ignoring Escape and outside pointerdown) and never synced `open` prop/input changes to `showPopover()` / `hidePopover()`. In Angular, `open = model(false)` made `isControlled()` always `true` because `false !== undefined`.
2. `Dropdown` lacked menu keyboard navigation (`ArrowDown`/`ArrowUp`/`Home`/`End`/`Escape`/`Enter`/`Space`/`Tab`), trigger `ArrowDown`/`ArrowUp` open, initial item focus, `closeOnSelect` (default `true`), and trigger focus restoration; `DropdownItem` used `tabIndex={0}` for enabled items instead of `-1` and omitted `aria-disabled`.
3. Uncontrolled overlay triggers omitted `aria-expanded` and `data-open`; `Dropdown` emitted a dangling `aria-labelledby` when no trigger was provided; `Popover` forwarded invalid `aria-haspopup` values (`tooltip`, `alertdialog`); button triggers were wrapped inside an outer `<button>`; and plain-text triggers lacked the shared `btn` recipe (`btn`, `data-variant="flat"`, `data-color="default"`).
4. `Toast` drew `.toast-progress` without running `ToastTimer` / `bindToastTimer`, so timed toasts never dismissed or paused on hover/focus/hidden page, and manual close had no at-most-once guard.
5. `InputOTP` stored a flat string instead of positional cells, lacked a hidden `name` submission input, `onComplete`/`complete` output, `aria-label`, `data-readonly`, multi-digit input, and form reset handling. `RadioGroup` omitted a generated `name` when `name` was unset and omitted `aria-orientation`, `aria-disabled`, and `aria-required`.

## Decisions

### 1. Shared core reuse, framework-native bindings
- Both `@umstack/solid` and `@umstack/angular` reuse `@umstack/core`'s `controlledDismiss`, `createToastQueue`, `createStoredPreference`, `parseStoredPreference`, `serializeStoredPreference`, `ToastTimer`, and `bindToastTimer` directly without duplicating core logic.
- **Solid 2 (`packages/solid/src/{overlay,dropdown,popover,toast,hooks,input-otp,radio,index}.ts(x)`):**
  - Added internal `useOverlay` and `useOverlayTrigger` (`src/overlay.tsx`) using split `createEffect`, `onSettled`, `children`, `omit`, and `untrack`. Authored `<button>` / `<Button>` triggers are enhanced in place (single native button, no nesting); fixed text triggers use a fast path without `children()` or authored-button effects.
  - Added `Toaster`, `createToastQueue`, and `useToast` under `./toast` and root `.` using Solid 2 `<For keyed={item => item.id}>` for in-place updates (including `promise()`) and focus transfer/restoration.
  - Added `useStoredPreference(key, options)` under `./hooks` and root `.` with `createMemo` keyed solely on `[store(), raw()]` so parsed objects preserve identity until stored text changes.
  - Updated `InputOTP` to positional cells (`<Repeat count={resolvedLength()}>`), hidden `name` input, `onComplete` with dedupe, `observeFormReset`, and synchronous batch tracking so back-to-back input events in one Solid batch do not drop digits. Updated `RadioGroup` with `createUniqueId()` fallback name and radiogroup ARIA attributes.
- **Angular 22 (`packages/angular/src/{overlay.ts,{dropdown,popover,toast,input-otp,radio-group,radio}.component.ts,hooks.ts,index.ts}`):**
  - Changed `UmDropdown` and `UmPopover` `open` from `model(false)` to `open = input<boolean | undefined>(undefined)` + `openChange = output<boolean>()` (matching `UmPagination`, `UmCheckboxGroup`, and `UmMultiAutocomplete`) so uncontrolled mode works (`open() === undefined`) while two-way `[(open)]` and owner-rejected controlled bindings remain supported.
  - Added internal `bindOverlay` (`src/overlay.ts`) with `DestroyRef`, `afterRenderEffect`, and trigger resolution supporting `trigger` text input, projected `<button trigger>` / `<um-btn trigger>` enhanced in place without nesting, projected non-button `[trigger]` wrapped in a styled `.btn`, and trigger-less mode without dangling `aria-labelledby`.
  - Added `UmToaster`, `createToastQueue`, `injectToast`, and `provideToastQueue` under `./toast` and root `.`. `UmToaster` provides an internal `TOAST_QUEUE` token via a lazy delegating queue proxy so projected children calling `injectToast()` during construction always target the active `[queue]` binding.
  - Added `injectStoredPreference(key, options)` under `./hooks` and root `.` returning `{ value: Signal<T>, set }` with `afterRenderEffect` subscription for SSR/hydration stability and `computed()` identity stability until stored text changes.
  - Updated `UmInputOtp` (positional cells, hidden `name`, `complete` output, `aria-label`, `data-readonly`, form reset) and `UmRadioGroup` / `UmRadio` (generated `resolvedName`, radiogroup ARIA attributes).

### 2. Performance optimizations (measured before/after on built `dist/`)
- **Solid 2:**
  - Replaced 30 inline conditional spreads `{...(cond ? { 'data-x': '' } : {})}` across 17 components (`card`, `switch`, `badge`, `progress`, `progress-circle`, `navbar`, `link`, `accordion`, `chip`, `toggle-button`, `tabs`, `spacer`, `breadcrumbs`, `scroll-shadow`, `avatar`, `spinner`, `skeleton`) with direct attribute bindings, eliminating `spread()` from `Switch` and removing per-render object/closure allocations.
  - Used Solid 2 `isStatic()` in `Button` (skipping `<Show>` wrappers when `href` and `loading` are statically absent) and `Toast` (skipping timer effects/listeners entirely on static persistent toasts), plus lazy `ToastTimer`/`bindToastTimer` and lazy `controlledDismiss`.
  - Removed redundant `createMemo`s, duplicate `disabled`/`required` DOM writes, and array allocations in `Checkbox`.
- **Angular 22:**
  - Added `ChangeDetectionStrategy.OnPush` to all 10 remaining default-strategy component files (`alert-dialog`, `drawer`, `form`, `listbox`, `menu`, `modal`, `modal-header`, `modal-body`, `modal-footer`, `tooltip`).
  - Replaced `styles: [':host { display: ...; }']` with `host: { style: 'display: ...' }` across `menu`, `listbox`, `tooltip`, `select`, `date-picker`, and `autocomplete` to avoid `Emulated` view encapsulation overhead (`_ngcontent` attributes and `<style>` injection).
  - Made `ToastTimer` / `bindToastTimer` lazy in `UmToast` (and avoided initial `offsetWidth` reflow on first mount), made `controlledDismiss` lazy and skipped redundant template-managed attribute writes in `overlay.ts`, bound `[indeterminate]` directly and skipped standalone `afterRenderEffect` in `UmCheckbox`, and replaced 8 `computed()` signals in `UmButton` with plain methods.

### 3. Review changes before merging
- **Solid triggers** were read once before being resolved, which created an authored button twice (its `ref` ran for an orphaned element) and left a button nested in the text wrapper when a trigger changed from text to a button. The fast path now applies only to a trigger that `isStatic()` reports as fixed, and a replaced button no longer clears the registration of its successor.
- **Angular triggers** were bound only on the first render. A `[trigger]` text or projected button that is added, replaced, or removed later is now bound, labelled, and released through the same path, using a `MutationObserver` on the projection slot.
- **Angular `UmInputOtp`** cells now carry the starting code as their native default, so a form reset shows it even when the code was not edited.

## Affected Boundaries

- `packages/solid/src/*` and `packages/solid/tests/*`
- `packages/angular/src/*` and `packages/angular/tests/*`
- `packages/mcp/test/catalog.test.ts` (`partial.toaster` updated to `['angular', 'react', 'solid', 'svelte', 'vue']`)
- `scripts/component-examples/overlays.mjs`, generated `docs/components/{popover,dropdown,dropdown-item,toaster}/AGENTS.md`, `docs/components/toast.md`, and `docs/hooks.md`
- No changes to `packages/core`, `packages/web`, `packages/remix`, `packages/react`, `packages/vue`, or `packages/svelte`.

## Verification Limits

- All unit/integration tests and benchmarks run in Node + jsdom with a minimal `showPopover`/`hidePopover`/`:popover-open` prototype stub and scoped fake timers; Playwright/browser E2E tests were not run.
- Native top-layer stacking, CSS anchor positioning (`position-area`), real browser `popovertarget` activation, real CSS animations, and cross-window `StorageEvent` delivery require browser verification.
