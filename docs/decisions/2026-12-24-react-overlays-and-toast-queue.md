# 2026-12-24: React overlays, toast lifecycle, toast queue, and stored preferences

## Context

Audit of `@umstack/react` against `@umstack/web` (`um-popover.ts`, `um-dropdown.ts`, `um-toast.ts`) and `@umstack/remix` (`popover.tsx`, `dropdown.tsx`, `toast.tsx`) identified four behavioral and accessibility defects:

1. Controlled `Dropdown` and `Popover` rendered `popover="manual"` with no light-dismiss replacement, so Escape and outside pointer presses never requested closing.
2. `Dropdown` rendered `role="menu"` without keyboard navigation, initial focus on open, close-on-select, or trigger focus restoration, and gave every enabled `DropdownItem` `tabIndex={0}` instead of `-1`.
3. Uncontrolled overlay triggers omitted `aria-expanded` and `data-open`; `Dropdown` emitted `aria-labelledby` pointing at a missing trigger id when `trigger` was omitted; `Popover` forwarded invalid `aria-haspopup` values (`tooltip`, `alertdialog`); button triggers were wrapped in a nested `<button>`; and plain-text triggers omitted the shared `btn` recipe (`btn`, `data-variant="flat"`, `data-color="default"`).
4. `Toast` only drew `.toast-progress` for `duration` without running `ToastTimer` / `bindToastTimer`, so timed toasts never dismissed or paused on hover/focus/hidden page; `ToastRegion` lacked `role="region"` and an accessible label.

In addition, React needed an imperative, SSR-safe toast queue (`createToastQueue`, `<Toaster>`, `useToast`) and a hydration-stable `useStoredPreference` hook adapted from UMSystem UI patterns without adding third-party dependencies.

## Decisions

### 1. Shared framework-free core primitives (`@umstack/core`)
- **`controlledDismiss`** (`packages/core/src/controlled-dismiss.ts`): extracted from `@umstack/remix/src/popover.tsx` into `@umstack/core` so both Remix and React reuse the same capture-phase `pointerdown` + `Escape` dismissal controller for `popover="manual"` overlays.
- **`createToastQueue`** (`packages/core/src/toast-queue.ts`): framework-free external store supporting `add`, `update`, `dismiss`, `clear`, `promise`, `maxVisible` FIFO waiting promotion, default `duration: 5000`, `closeable: true`, referentially stable `getSnapshot()`, and empty `getServerSnapshot()` for SSR. `promise()` updates a single loading toast (`duration: 0`) in place on resolve/reject and returns the caller's promise unchanged so rejections are never swallowed.
- **`createStoredPreference`** (`packages/core/src/stored-preference.ts`): framework-free `localStorage`-backed store with in-memory volatile fallback when storage access throws, same-tab listener registry, cross-tab `storage` event syncing (including `key === null` clear events), and `parseStoredPreference` / `serializeStoredPreference` helpers that fall back to `defaultValue` on missing or damaged data.

### 2. React overlays (`packages/react/src/overlay.tsx`, `dropdown.tsx`, `popover.tsx`)
- Added an internal `useOverlay` hook shared by `Dropdown` and `Popover` that owns controlled/uncontrolled state, applies `defaultOpen` once under React 19 `StrictMode`, keeps latest callbacks without resubscribing DOM listeners, filters stale async `toggle` microtasks, suppresses redundant `onOpenChange` notifications that merely repeat the current controlled `open` value, activates `controlledDismiss` while `controlled && open`, and hides popovers without firing `onOpenChange` on unmount.
- Added `useOverlayTrigger` to clone native `<button>` and `@umstack/react` `Button` elements (merging their `ref`, `id`, `className`, `onClick`, and `onKeyDown`) instead of nesting `<button>` inside `<button>`. Non-button triggers are wrapped in a `<button type="button" className="... btn" data-variant="flat" data-color="default">` with `@umstack/core/css/button` imported.
- Mapped `Popover` `aria-haspopup`: `alertdialog` maps to `'dialog'`, `tooltip` omits `aria-haspopup`, and `dialog`/`menu`/`listbox`/`tree` pass through.
- Added Remix-equivalent keyboard navigation to `Dropdown` (ArrowDown/ArrowUp/Home/End/Escape/Enter/Space/Tab, trigger ArrowDown/ArrowUp opening to first/last item, focus on first enabled item on open, focus restoration on close), set `DropdownItem` `tabIndex={-1}` and `aria-disabled`, and added `closeOnSelect` (default `true`).

### 3. React Toast, Toaster, and `useStoredPreference`
- Standalone React `Toast` binds `ToastTimer` + `bindToastTimer` when `duration > 0` and leaves an omitted `duration` persistent to preserve existing React consumers. `ToastRegion` sets `role="region"` and defaults `label` to `"Notifications"`.
- Added `createToastQueue`, `<Toaster queue>`, and `useToast` under `@umstack/react/toast` and root `@umstack/react` (no manifest subpath changes). `<Toaster>` uses `useSyncExternalStore` for SSR safety and moves focus to the next toast's close button or restores previous focus when a focused toast closes.
- Added `useStoredPreference(key, { defaultValue, parse?, serialize? })` under `@umstack/react/hooks` and root `@umstack/react` (no manifest subpath changes).
- Documented explicitly in `docs/components/toast.md` and `docs/hooks.md` that the toast queue UI and `useStoredPreference` currently exist only in React.

## Affected Boundaries

- `packages/core/src/{controlled-dismiss,toast-queue,stored-preference,index}.ts`
- `packages/remix/src/{popover,dropdown}.tsx` (imports `controlledDismiss` from `@umstack/core`)
- `packages/react/src/{overlay,dropdown,popover,toast,hooks,index}.ts(x)`
- Vue, Svelte, Solid, and Angular adapters were audited read-only and intentionally left unchanged in this change.

## Verification Limits

- All unit and integration tests run in Vitest + jsdom under React `StrictMode` with scoped fake timers and a minimal `showPopover`/`hidePopover`/`:popover-open` prototype stub (matching `packages/remix/src/__tests__/overlay.test.tsx`).
- No browser/Playwright E2E tests were run; native top-layer stacking, CSS anchor positioning (`position-area`), real `popovertarget` browser activation, and cross-window `StorageEvent` delivery require browser verification.
