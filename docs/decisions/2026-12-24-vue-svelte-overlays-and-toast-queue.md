# 2026-12-24: Vue 3.5 and Svelte 5 overlay parity, toast queue, and stored preferences

## Context

Following the React overlay, toast queue, and stored preference work ([2026-12-24-react-overlays-and-toast-queue.md](2026-12-24-react-overlays-and-toast-queue.md)), an audit of `@umstack/vue` and `@umstack/svelte` identified remaining parity defects and missing features:

1. Controlled `Dropdown` and `Popover` in both Vue and Svelte rendered `popover="manual"` without wiring `@umstack/core`'s `controlledDismiss`, so `Escape` (outside the menu in `Dropdown`, or anywhere in `Popover`) and outside `pointerdown` never requested closing. Vue `Dropdown` and `Popover` also hid popovers in `onUnmounted`, after Vue clears template refs, leaving popovers open on unmount.
2. Vue `Popover` forwarded `role` directly to `aria-haspopup`, emitting invalid values for `tooltip` and `alertdialog`. Svelte `Popover` omitted `aria-expanded` when uncontrolled and unconditionally fired `onOpenChange` on `toggle` without coordinating trigger clicks, risking duplicate or spurious notifications.
3. Vue `Dropdown` and `Popover` always rendered an empty `<button>` trigger (and `Dropdown` emitted a dangling `aria-labelledby`) when no `#trigger` slot was passed.
4. Authoring a native `<button>` or `@umstack/*` `Button` inside the `#trigger` slot / `trigger` snippet nested `<button>` inside `<button>`.
5. `Dropdown` in both Vue and Svelte lacked a `closeOnSelect` prop (defaulting to `true`, accounting for Vue's absent-boolean-to-`false` casting).
6. `InputOTP` in both Vue and Svelte lacked completion notification (`@complete` in Vue, `onComplete` in Svelte).
7. Neither Vue nor Svelte yet exposed `<Toaster>`, `createToastQueue`, `useToast`, or `useStoredPreference`.

## Decisions

### 1. Trigger composition without nested `<button>` (backward compatible)

- **Vue 3.5 (`packages/vue/src/overlay.ts`)**: `Dropdown.vue` and `Popover.vue` render `#trigger` through a render function (`RenderTrigger` calling `renderOverlayTrigger`), preserving Vue's active ref owner context:
  - Plain labels and non-button content remain backward compatible and are wrapped in `<button type="button" class="<prefix>-trigger btn" data-variant="flat" data-color="default">`.
  - A single native `<button>` or `@umstack/vue` `Button` VNode passed directly in `#trigger` is automatically detected and cloned via `cloneVNode(vnode, props, true)` (merging refs, classes, handlers, `id`, `popovertarget`, and ARIA attributes) so existing button triggers produce a single native `<button>` with zero boilerplate.
  - Scoped slot props (`#trigger="{ props, open }"`) and an explicit `triggerAsChild` prop are also supported for custom trigger components; when `props` is already bound (`aria-controls === popupId`) or `triggerAsChild` is set, the slot renders directly without wrapping or double-cloning.
  - Empty or omitted `#trigger` slots render nothing and omit `aria-labelledby` on `Dropdown`.
- **Svelte 5 (`packages/svelte/src/overlay.ts`, `Button.svelte`, `Dropdown.svelte`, `Popover.svelte`)**: Svelte 5 snippets compile directly to imperative DOM instructions with no inspectable VNode tree, and compiled snippet default arguments prevent inspecting `fn.length`.
  - Default `{#snippet trigger()}Label{/snippet}` remains 100% backward compatible and wraps the label in the styled trigger `<button>`.
  - Adding `triggerAsChild` renders `{@render trigger(triggerProps)}` directly without a wrapper `<button>`. `triggerProps` carries all declarative ARIA/popover attributes (SSR-safe) plus a Svelte 5 `createAttachmentKey()` attachment that captures `triggerRef`, preserves any authored `id` for `aria-labelledby`, and attaches `click`/`keydown` listeners cleanly without clobbering user `onclick`/`onkeydown` handlers regardless of spread order.
  - `Button.svelte` now forwards `...rest` attributes (including attachment keys) and merges `class={['btn', className]}` so `<Button {...props}>` works directly as a single native button trigger.

### 2. Controlled dismissal, toggle deduplication, `closeOnSelect`, and `InputOTP` completion

- Wired `@umstack/core`'s `controlledDismiss` in Vue and Svelte `Dropdown` and `Popover`, activating it only while `controlled && open` and disposing it on close and unmount. Vue hides popovers in `onBeforeUnmount` before template refs clear, and both adapters guard `handleToggle` with a `disposed` flag and `:popover-open` DOM state check so unmounting or stale toggle events never fire spurious close callbacks.
- Mapped `Popover` `aria-haspopup`: `tooltip` omits it, `alertdialog` maps to `'dialog'`, and `dialog`/`menu`/`listbox`/`tree` pass through.
- Added `nativeOpen` tracking to Svelte `Popover` so uncontrolled triggers expose `aria-expanded` and `data-open`, and deduplicated `onOpenChange` across trigger clicks, `toggle` events, and controlled prop updates.
- Added `closeOnSelect` defaulting to `true` (explicitly defaulted in Vue `withDefaults` to avoid Vue's absent-boolean `false` coercion).
- Added `@complete` emit to Vue `InputOTP.vue` and `onComplete` callback prop to Svelte `InputOTP.svelte`, deduplicating repeated completions until the code is shortened or changed, matching React.

### 3. Toast queue (`Toaster`, `createToastQueue`, `useToast`) and `useStoredPreference`

- Reused `@umstack/core`'s `createToastQueue` directly in `packages/vue/src/toast-queue.ts` and `packages/svelte/src/toast-queue.ts`, exported through `./toast` and the package root barrels without adding new manifest subpaths.
- `Toaster.vue` uses `shallowRef` initialized from `getServerSnapshot()` and subscribes on mount; `Toaster.svelte` uses `$state.raw` initialized from `getServerSnapshot()` and subscribes in a client `$effect`. Both provide their active queue via framework context (`provide`/`inject` in Vue, `setContext`/`getContext` in Svelte), accept reactive content (Vue VNodes/render functions, Svelte `Snippet`s), forward `timerRevision` so in-place `queue.update()` calls restart timers and progress indicators cleanly, and restore focus to the next toast close button or previous focused element on dismissal.
- Reused `@umstack/core`'s `createStoredPreference`, `parseStoredPreference`, and `serializeStoredPreference` in `useStoredPreference` under `./hooks` and root barrels:
  - Vue returns `{ value, setValue, remove }` where `value` is a `WritableComputedRef<T>` backed by a `shallowRef` raw snapshot and cached parse result, preserving exact object identity until the stored text or key changes and supporting `v-model` and in-place ref edits.
  - Svelte returns a `StoredPreference<T>` implementing Svelte's writable store contract (`$pref`, `set`, `update`, `remove`) plus a reactive `.value` property backed by `$state.raw`, using a plain `lastPublished` cache to avoid effect loops and preserve object identity until stored text changes.

## Review changes before merging

- Vue Dropdown and Popover ignored a trigger slot that was added, removed or replaced after mounting (render-function parents and `v-if` slots). The trigger renderer now receives the slot as a prop, so it re-renders with it.
- Svelte `Button` accepted `onpointerdown` through its new rest attributes but never called it. It now runs before the ripple.

## Affected Boundaries

- `packages/vue/src/{overlay,Dropdown,Popover,InputOTP,Toast,ToastRegion,Toaster,toast-queue,toast,dropdown,popover,hooks,index}.*`
- `packages/svelte/src/{overlay,Button,Dropdown,Popover,InputOTP,Toast,ToastRegion,Toaster,toast-queue,toast,dropdown,popover,hooks.svelte,hooks,index}.*`
- `packages/vue/tests/{overlay,input-otp,toast,stored-preference}.test.ts`
- `packages/svelte/tests/{overlay,OverlayHarness,input-otp,toast,ToasterHarness,ToasterDemoChild,stored-preference,StoredPreferenceHarness,hooks}.*`
- `packages/mcp/test/catalog.test.ts` (`partial.toaster` updated to `['react', 'svelte', 'vue']`)
- `scripts/component-examples/overlays.mjs`, `docs/components/toast.md`, `docs/hooks.md`, and generated guides under `docs/components/`
- `packages/core` was not modified.

## Verification Limits

- All unit, integration, and SSR hydration tests run in Vitest + jsdom with scoped fake timers and a minimal `showPopover`/`hidePopover`/`:popover-open` prototype stub.
- No Playwright or live browser E2E checks were run; native top-layer stacking, CSS anchor positioning, real `popovertarget` activation, and cross-window `StorageEvent` delivery require browser verification.
