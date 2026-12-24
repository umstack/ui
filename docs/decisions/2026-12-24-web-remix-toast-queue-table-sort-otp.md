# 2026-12-24: Web and Remix Toaster, TableColumn sort, InputOTP autofill/completion, and Remix `useStoredPreference`

## Context

Following the toast queue, table sort, InputOTP autofill/completion, and stored preference work in `@umstack/react`, `@umstack/vue`, and `@umstack/svelte` ([2026-12-24-react-overlays-and-toast-queue.md](2026-12-24-react-overlays-and-toast-queue.md), [2026-12-24-react-parity-and-performance.md](2026-12-24-react-parity-and-performance.md), [2026-12-24-vue-svelte-overlays-and-toast-queue.md](2026-12-24-vue-svelte-overlays-and-toast-queue.md)), `@umstack/web` and `@umstack/remix` had four remaining parity gaps:

1. **Toast queue UI**: Neither `@umstack/web` nor `@umstack/remix` exposed a `Toaster` backed by `@umstack/core`'s `createToastQueue` (`packages/core/src/toast-queue.ts`).
2. **TableColumn sorting**: `TableColumn` in `packages/remix/src/table.tsx` and `UmTableColumn` in `packages/web/src/elements/um-table.ts` exposed `sortable` and `sortDirection`/`sort-direction` without a sort button or sort callback/event, while `aria-sort` needed to remain strictly `'ascending' | 'descending' | 'none'` for sortable columns and absent otherwise.
3. **InputOTP first-cell `maxLength` and completion notification**: Both `packages/web/src/elements/um-input-otp.ts:75` and `packages/remix/src/input-otp.tsx:81` set `maxLength`/`maxlength` to `1` on cell 0 (truncating browser `autocomplete="one-time-code"` autofill to one digit before multi-digit distribution), and neither emitted a deduplicated completion notification (`um-complete` in Web, `onComplete` in Remix).
4. **Stored preferences**: `@umstack/remix` lacked `useStoredPreference` on `@umstack/core`'s `createStoredPreference`, while `@umstack/web` has no hooks layer.

## Decisions

### 1. Toast queue (`UmToaster` in Web, `Toaster` + `useToast` in Remix)
- **Web (`packages/web/src/elements/um-toast.ts`, `src/index.ts`, `src/register.ts`)**:
  - Exported `UmToaster` (registered as `um-toaster`), `createToastQueue`, and `defaultToastQueue` from `@umstack/web/toast` and `@umstack/web` (preserving existing `./toast` subpath layout without adding a new manifest subpath).
  - `<um-toaster>` accepts a `queue` property (defaulting to `defaultToastQueue`) and `placement` / `label` attributes. It renders a `popover="manual"` `.toast-region[role="region"][aria-live="polite"]` wrapper and manages `.toast[role="alert"]` entries keyed by `item.id` using `@umstack/core`'s `ToastTimer` and `bindToastTimer`.
  - String content for `title`, `description`, `icon`, and `action` is written exclusively via `textContent` (never `innerHTML`); DOM `Node` values are attached in place without detaching unchanged focused elements.
  - Supports `maxVisible` waiting promotion, in-place updates, `timerRevision` timer and `.toast-progress` restarts, `promise()` lifecycle, focus restoration to the next close button or previously focused element on dismissal, clean `disconnectedCallback()`/`connectedCallback()` timer pause/resume and subscription teardown, and queue swapping (clearing prior entries even when swapped while disconnected).
- **Remix (`packages/remix/src/toast.tsx`, `src/index.ts`)**:
  - Exported `Toaster`, `useToast`, `createToastQueue`, and `defaultToastQueue` from `@umstack/remix/toast` and `@umstack/remix` (no manifest subpath changes).
  - Updated `Toast` and `ToastRegion` so `color`, `variant`, `closeable`, `action`, `toastId`, `timerRevision`, and `placement` work as reactive render props while preserving backward compatibility with `setup` options. `Toast` restarts `ToastTimer` and keys `.toast-progress` on `${duration}-${timerRevision}`.
  - `Toaster` initializes from `activeQueue.getServerSnapshot()` for SSR safety, subscribes on the client in `handle.queueTask()`, cleans up on `handle.signal` abort, provides its active queue through Remix context (`handle.context.set(() => activeQueue)`), keys rendered toasts by queue generation + `item.id`, and restores focus after DOM updates via `handle.queueTask()`.
  - `useToast` supports Remix's `useToast(handle, queue?)` (reading an ancestor `<Toaster>` context) as well as `useToast(queue?)` / `useToast()`.

### 2. TableColumn sort without nested `<button>`
- **Remix (`packages/remix/src/table.tsx`)**: Added `onSort?: (direction: 'asc' | 'desc') => void` (and render-prop `sortable` alongside `setup.sortable`). Renders `<button type="button" class="table-sort-button">` only when both `sortable` and `onSort` are provided, reading the latest `handle.props.onSort` and `handle.props.sortDirection` on click (`'asc'` when unsorted or `'desc'`, `'desc'` when `'asc'`). Leaves authored header buttons untouched when `onSort` is omitted.
- **Web (`packages/web/src/elements/um-table.ts`)**: Added explicit boolean opt-in attribute `sort-button` on `UmTableColumn`. Only when both `sortable` and `sort-button` are present (and no authored `<button>` already exists inside the `<th>`), `UmTableColumn` wraps its header content in `<button type="button" class="table-sort-button">` and dispatches a bubbling, composed `um-sort` `CustomEvent` with `{ direction: 'asc' | 'desc' }` (starting at `'asc'` and toggling against `sort-direction`). Dynamically removing `sort-button` or `sortable` unwraps the header label back into `<th>` without losing child nodes.
- Both adapters emit `aria-sort="ascending" | "descending"` for a column with a sort direction, `"none"` for other sortable columns, and omit it otherwise, reusing the existing `.table-sort-button` styles and arrow indicators in `packages/core/src/css/table.css`.

### 3. InputOTP cell 0 `maxLength` and completion notification
- **Web (`packages/web/src/elements/um-input-otp.ts`)**: Set `input.maxLength = i === 0 ? length : 1` (recalculated when `length` changes) and added a bubbling, composed `um-complete` `CustomEvent` with `{ value }` that fires once per completed code and resets when the code becomes incomplete or changes.
- **Remix (`packages/remix/src/input-otp.tsx`)**: Set `maxLength={i === 0 ? length : 1}` and added `onComplete?: (value: string) => void` reading the latest `handle.props.onComplete`, deduplicated per completed code until shortened or changed.

### 4. Remix `useStoredPreference` (and Web documentation)
- **Remix (`packages/remix/src/hooks.ts`, `src/index.ts`)**: Added `useStoredPreference(handle, key, options)` returning `{ value, setValue, remove }`, matching Remix's handle-first setup hook pattern (`key` and `options` accept values or accessors). Starts from `store.getServerSnapshot()` (`defaultValue`) during SSR without touching `window` or `localStorage`, reconciles and subscribes in `handle.queueTask()`, cleans up on `handle.signal` abort, performs synchronous functional updates via `store.getSnapshot()`, and caches the parsed object keyed by `(key, raw)` so parsed objects preserve reference identity until the stored text changes.
- **Web**: `@umstack/web` has no hooks layer; documented explicitly in `docs/hooks.md` that Web Components and vanilla JavaScript applications use `@umstack/core`'s `createStoredPreference` directly.

### 5. Review changes before merging
- **Toast focus, all adapters:** a toast that had been focused and then blurred by a click on the page background still counted as focused, so its expiry pulled focus out of a field the user had moved to. The duplicated focus code is now `restoreToastFocus()` in `@umstack/core`, which leaves focus alone when another control has it.
- **Web `um-complete`:** writing the value back to the `value` attribute during `um-change` marked the code as already reported, so `um-complete` never fired. Completion is now decided before `um-change` is dispatched.

## Affected Boundaries

- `packages/web/src/{elements/um-toast,elements/um-table,elements/um-input-otp,index,register}.ts` and `packages/web/src/__tests__/{um-toast,um-table-regressions,um-input-otp,input-otp-interaction}.test.ts`
- `packages/remix/src/{toast,table,input-otp,hooks,index}.ts(x)` and `packages/remix/src/__tests__/{toast,button-table,editable-fields,hooks}.test.tsx`
- `scripts/component-examples/{overlays,navigation,forms}.mjs`
- `docs/components/toast.md`, `docs/hooks.md`, and regenerated guides under `docs/components/`
- `packages/mcp/test/catalog.test.ts` (every component now ships in all seven adapters, so the list of known gaps is gone)
- `packages/core/src/toast-focus.ts` and the toaster in every adapter (focus rule below)

## Verification Limits

- Unit, integration, and Remix `renderToString` SSR checks run in Vitest + jsdom with scoped fake timers and stubbed `showPopover`/`hidePopover`.
- No Playwright or live browser E2E checks were run; native top-layer popover stacking, real SMS/browser `one-time-code` autofill, visual CSS `.table-sort-button` / `.toast-progress` animations, and cross-window `StorageEvent` delivery require browser verification.
