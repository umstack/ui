# Core Controllers, State Machines & Accessibility

> **Back to atlas:** [README.md](README.md) · **Package:** `@umstack/core`
> (`packages/core/src/`) · **Verified at HEAD:** `d2494ac` (`2026-12-22`)

## Architectural Boundary

`@umstack/core` owns all framework-independent types (`packages/core/src/types.ts`), state
models, DOM controllers, accessibility helpers, media-query subscriptions, and shared
test-support contracts (`packages/core/test-support/`). Its sole runtime dependency is
`@internationalized/date@3.12.4` (`packages/core/package.json:110-112`). Core contains **zero**
custom elements (legacy elements were removed in commit `6a4cfe6`;
[2026-12-02-remove-legacy-dead-code.md](../decisions/2026-12-02-remove-legacy-dead-code.md)) and
zero framework imports.

## Shared State & Controller Inventory

| Controller / Helper | Code Anchor | Primary Responsibility & Lifecycle Contract |
| --- | --- | --- |
| `DialogController` | `packages/core/src/dialog.ts:46-185` | Shared native `<dialog>` lifecycle across **all 7 adapters**: `showModal()`, dynamic Tab-stop trapping (with native radio-group collapse; `dialog.ts:22-43`), backdrop drag-guard (`pointerdown` + `click` outside rect; `dialog.ts:76-86`), `method="dialog"` form interception (`dialog.ts:87-95`), `[data-dialog-close]` actions, automatic heading/body ARIA association via `MutationObserver` (`dialog.ts:106-107,166-184`), and focus restoration (`dialog.ts:157-161`). |
| `CollectionState`, `CollectionTypeahead`, `CollectionController` | `packages/core/src/collection.ts:25-315` | Keyed selection (`none`/`single`/`multiple`), O(1) key-to-position map for range selection (`collection.ts:30,94-107`), `disallowEmptySelection`, 500ms accent-insensitive buffered typeahead (`collection.ts:120-138`), roving tabindex, and menu/listbox disabled semantics (disabled menu items focusable without activation; disabled listbox options skipped). |
| `TreeState`, `TreeController` | `packages/core/src/tree.ts` | Expansion, keyed selection over `CollectionState`, on-demand branches (loading, error with retry, loaded), and one tab stop. `TreeState.rows` is the flat list of visible rows, with their ARIA attributes, that every adapter renders. `load()` runs only after rendering and aborts work for removed items. |
| `TreeSelectState`, `TreeSelectController` | `packages/core/src/tree-select.ts` | A form field over `TreeState`. With several choices a ticked parent covers its enabled contents, and the value is the highest fully ticked items plus keys that are not loaded. Search filters the tree without changing selection or loaded branches. A hidden native `select` carries the form value. |
| `AutocompleteState`, `AutocompleteController` | `packages/core/src/autocomplete.ts:56-278`, `packages/core/src/autocomplete-controller.ts:12-190` | Keyed single/multi selection over `CollectionState`, independent input query vs selected label, the same `foldSearchText` matching as `CommandPalette`, section grouping, fixed-height virtualization (`>50` items default; `autocomplete.ts:102`), hidden selected-key form fields, and synchronous DOM sync before consumer callbacks (`autocomplete.ts:85-92`). |
| `CommandPaletteState`, `CommandPaletteController` | `packages/core/src/command-palette.ts`, `packages/core/src/search-text.ts` | Command palette in all 7 adapters. The state is read during rendering; renderers call `commit(options)` after each render. Composes `DialogController` and `bindHotkey`, resets the query at each opening, and closes with focus restored before `onAction`. `foldSearchText` ignores case, stress marks and apostrophes and keeps `й`/`ї` apart from `и`/`і` ([contract](../components/command-palette.md)). |
| `CheckboxGroupState` | `packages/core/src/checkbox-group.ts:46-98` | Deduplicated controlled/uncontrolled selection, immutable `initial` reset default (`checkbox-group.ts:54-58,79`), native vs `aria` validation (`checkbox-group.ts:82-97`), disabled/readOnly guards. Exposes `CheckboxGroupBinding` for Vue/Svelte/Solid/Remix contexts. |
| `NativeSelectController` | `packages/core/src/native-select.ts:15-91` | Controlled/uncontrolled value ownership and microtask-deferred native form reset (respecting `event.defaultPrevented`; `native-select.ts:41-47`) over native `<select>` across all 7 adapters. |
| `DateFieldState`, `CalendarState`, `date.ts`, `date-picker-grid.ts` | `packages/core/src/date-field.ts:40-274`, `packages/core/src/calendar.ts:35-180`, `packages/core/src/date.ts:20-56`, `packages/core/src/date-picker-grid.ts:15-94` | `@internationalized/date`-backed segmented date/time editing (`year`/`month`/`day`/`hour`/`minute`/`second`/`dayPeriod`), localized numerals, multi-month calendar grid, min/max/unavailable bounds, plus lightweight grid helpers for simpler adapter DatePickers. |
| `SearchInputController` | `packages/core/src/search-input.ts:44-177` | Controlled/uncontrolled search draft, IME composition deferral (`compositionstart`/`compositionend`; `search-input.ts:68-83`), debounced `onSearch`, immediate Enter flush, microtask form reset, and pending-work cancellation on disable/readOnly/external value change/disposal. |
| `CopyController` | `packages/core/src/copy-button.ts:13-95` | 4-state clipboard controller (`idle` → `pending` → `copied`/`error` → `idle`), stale-attempt invalidation when `text` or `disabled` changes mid-flight (`copy-button.ts:29-40,70-73`), configurable reset timer (`2000ms`), and disposal. |
| `ToastTimer`, `bindToastTimer` | `packages/core/src/toast-timer.ts:2-54` | Remaining-time countdown paused by an independent `Set<string>` of reasons (`pointer`, `focus`, `hidden`, `disconnected`), toggling `data-paused` and cleaning up via `AbortController`. |
| `UploadController`, `selectUploadFiles`, `formatFileSize` | `packages/core/src/upload.ts:9-147` | MIME/extension/size/count validation (`maxSize=0` and `maxFiles=0` reject all files; `upload.ts:11-12`), nested `dragDepth` counter (`upload.ts:64,92-109`), `DataTransfer` input sync (`upload.ts:45-50`), unit-promotion formatting (`1048575 B` → `1 MB`; `upload.ts:33`). |
| `AvatarImageController`, `AvatarGroupController` | `packages/core/src/avatar.ts:3-96` | `Intl.Segmenter` grapheme-safe initials (`avatar.ts:2-6`), cached-image load/error tracking (`empty` → `loading` → `loaded`/`error`), non-destructive `data-avatar-overflow` hiding via `MutationObserver`. |
| `bindStepper`, `pagination*`, `stepNumberValue`, `progressPercent`, `triggerRipple`, `clickOnActivationKey` | `packages/core/src/stepper.ts:14-202`, `packages/core/src/pagination.ts:35-104`, `packages/core/src/number-input.ts:8-30`, `packages/core/src/progress.ts:2-6`, `packages/core/src/ripple.ts:7-50`, `packages/core/src/activation.ts` | Roving-focus Arrow/Home/End stepper navigation; bounded pagination window descriptors; decimal-preserving numeric stepping from 0 (`1.25 + 1 = 2.25`); 0–100 native `<progress>` & slider clamping; reduced-motion-safe ripple with `animationend` + `animationcancel` + deadline cleanup (`ripple.ts:34-38`); Enter/Space activation of focused `menuitem` and `option` elements in the React, Solid, Vue and Angular adapters. |
| `SignaturePadState`, `connectSignaturePad`, `parseSignature`, `signatureToPng` | `packages/core/src/signature-pad.ts`, `packages/core/src/signature.ts` | One SVG string for drawn and typed signatures, read strictly so foreign markup counts as empty. Undo keeps earlier values, controlled owners accept each change, and a pen replaces a resting palm. |
| `KanbanState`, `KanbanController`, `moveKanbanCard` | `packages/core/src/kanban.ts` | Lift, aim and drop by keyboard or pointer, the "Move to…" menu, column limits, and one tab stop per board. The owner's `columns` are the only data: unanswered moves are an overlay on top, and after the answer the data decides between "moved" and "returned". |
| `CarouselController` | `packages/core/src/carousel.ts` | Position on native scroll snapping: controlled/uncontrolled index, settled-scroll adoption, rejected-swipe return, indicators, keyboard focus in off-screen slides, an endless ring built with CSS `order`, mouse dragging, and rotation that stops on focus, hover, and reduced motion. |
| `InputMask`, `InputMaskController` | `packages/core/src/input-mask.ts`, `input-mask-controller.ts` | Slot rules, raw and shown values, and gaps; and the native input binding: edits read from the changed text, input methods, autofill, its own undo history, owner refusal, reset, and validity. |
| `TransferListState`, `TransferListController` | `packages/core/src/transfer-list.ts` | Two lists over one ordered value. The selection survives a search, but select-all covers only shown items. A move is announced and moves focus only once the owner has accepted it. Reordering permutes shown items among their own slots, so hidden ones stay in place. |
| `PhoneFieldState`, `connectPhoneField`, `syncPhoneField` | `packages/core/src/phone-field.ts`, `packages/core/src/phone.ts` | One international value from typed, pasted, or autofilled text; cursor-stable formatting, live country recognition, controlled-owner answers that arrive late, a length check with an optional `validate`, and the searchable country popup. |
| `MoneyFieldState`, `parseMoney`, `toMinorUnits` | `packages/core/src/money-field.ts`, `packages/core/src/money.ts` | Exact money on `BigInt`: ISO 4217 decimal places, text reading with both decimal marks, no rounding or clamping of typed amounts, an empty value for unreadable text, and a currency change that keeps the amount. |
| `ProductTourState`, `ProductTourController` | `packages/core/src/product-tour.ts` | Tour and hint in all 7 adapters. `open` is always owned by the application, and nothing opens on load. Non-modal: the page stays usable. Skips steps whose element is missing or hidden, moves on when an element disappears, and reports one end event with `reason` and the unchanged `version`. Renderers call `commit(options)` after each render. |
| `ChatMessageListController` | `packages/core/src/chat-message.ts` | Conversation scroll position: follows the end only while the reader is there, keeps the first visible message in place otherwise, counts unseen messages, and announces each complete message once. `chatMessageView` limits source links to http, https, and relative addresses. |
| `DiffViewerController` | `packages/core/src/diff-viewer.ts` | Text comparison in slices (`text-diff.ts`, 1,000,000 characters per text), controlled/uncontrolled view, folds, parts of at most 300 rows, change navigation with announcements, and cancelled out-of-date comparisons. |
| `ViewController` and its six viewers | `packages/core/src/view-controller.ts`, `view.ts`, `json-viewer.ts`, `log-viewer.ts`, `code-block.ts`, `markdown-viewer.ts`, `formula-viewer.ts`, `expandable-text.ts` | Content as plain data that a server prints and the browser takes over; updates change only what differs. All input is untrusted. Limits: 10,000 JSON entries and 256 levels, 500,000 Markdown characters, 10,000 formula characters. |
| `FileViewerController` | `packages/core/src/file-viewer.ts` | Current file (controlled/uncontrolled index), type detection, one cancellable load per file, object URL release, PDF/image/text display, zoom, rotation, panning, download, retry, and pluggable renderers. File bytes are untrusted: markup is shown as text and object URLs use a fixed safe type. |
| Hook primitives | `packages/core/src/debounce.ts:2-31`, `packages/core/src/hotkey.ts:62-76`, `packages/core/src/interact-outside.ts:7-28`, `packages/core/src/element-size.ts:7-26`, `packages/core/src/announcer.ts:6-47` | `Debouncer` commits the last value after a pause. `bindHotkey` maps `mod` to Cmd or Ctrl, matches the physical key when the layout gives a non-Latin letter, and ignores repeats, IME input and plain keys typed in a field. `observeInteractOutside` reports only a press that starts and ends outside, so a scroll does not count. `observeElementSize` reports the border box. `Announcer` moves its live region into the open modal dialog, because everything outside one is inert. Every one returns or exposes its cleanup and is safe on the server. |
| Layout helpers | `packages/core/src/layout-components.ts:80-93` | `stackStyle`, `gridStyle` and `aspectRatioStyle` turn the shared layout options into inline custom properties. |

## State-Machine Transition Summary

| Machine | States | Critical Guard / Transition Rule |
| --- | --- | --- |
| `DialogController` (`dialog.ts:46-165`) | `closed` → `open` ↔ `close-requested` / `awaiting-native-close` → `closed` | Direct native `dialog.close()` clears `dialog.open` synchronously while `wasOpen=true` blocks premature reopen (`dialog.ts:120-122`) until the queued native `close` event delivers its original `returnValue`. |
| `CopyController` (`copy-button.ts:13-95`) | `idle` → `pending` → `copied` \| `error` → `idle` (or `disposed`) | Any `text` or `disabled` change inside `sync()` invalidates the active attempt token so stale clipboard promises cannot overwrite newer state (`copy-button.ts:32-38,72`). |
| `ToastTimer` (`toast-timer.ts:2-54`) | `stopped` → `running` ↔ `paused` → `expired` | Resumes countdown only when the `reasons` set becomes empty (`pointer`, `focus`, `hidden`, `disconnected` tracked independently). |
| `SearchInputController` (`search-input.ts:44-177`) | `idle` ↔ `debouncing` ↔ `composing` → `disposed` | `compositionstart` cancels pending debounce; `Enter` while not composing flushes immediately; `disabled`/`readOnly`/external `value` change/reset cancels pending search. |
| `UploadController` (`upload.ts:60-147`) | `idle` ↔ `dragging`, `idle` → `invalid` | Tracks nested `dragDepth` across child elements; rejected single-file replacement retains current file (`upload.ts:24`). |
| `AvatarImageController` (`avatar.ts:8-54`) | `empty` → `loading` → `loaded` \| `error` | Checks `image.complete` synchronously for cached hits (`avatar.ts:39-41`); ignores unchanged `src` across re-renders. |

## Critical Lifecycle & Native HTML Invariants

1. **Controlled vs. Uncontrolled Ownership:** Controllers distinguish `value` (owner-controlled)
   from `defaultValue` (captured once at initialization and retained for form `reset`).
   Callbacks *request* transitions; controlled owners can reject them by keeping their prop
   unchanged (`dialog.ts:135-140`, `checkbox-group.ts:75`, `native-select.ts:79`).
2. **Synchronous DOM/Form Synchronization Before Callbacks:** `NativeSelectController`
   (`native-select.ts:81-84`), `AutocompleteState` (`autocomplete.ts:85-92`), `UploadController`
   (`upload.ts:119-122`), and `CheckboxGroup` adapters flush native `.value`/`.checked`/`.files`
   and validity *before* invoking consumer callbacks, because callbacks may immediately submit
   the form.
3. **Microtask Form Reset Ordering:** `NativeSelectController` (`native-select.ts:41-47`),
   `UploadController` (`upload.ts:86-90`), and `SearchInputController`
   (`search-input.ts:114-120`) defer native `reset` handling via `queueMicrotask` so downstream
   listeners can call `preventDefault()`; accepted resets restore `initial` defaults without
   emitting user-change callbacks.
4. **Native HTML Default vs. ARIA Composites ([native-html.md](../components/native-html.md)):**
   - **Native controls:** `Button`/`Link` (`button`/`a`),
     `Input`/`Textarea`/`SearchInput`/`NumberInput`/`InputOTP` (`input`/`textarea`),
     `Checkbox`/`Radio`/`Switch` (native checkable inputs + `fieldset`/`legend`), `Slider`
     (`input type="range"`), `Select` (visible `<select>`/`<option>`),
     `Progress`/`ProgressCircle` (native `<progress>` scaled 0–100 via `progressPercent`),
     `Accordion` (`<details>`/`<summary>`), `Modal`/`Drawer`/`AlertDialog` (`<dialog>`),
     `DropdownItem` (`button type="button"`), `MenuDivider`/`Divider` (`<hr>`), `Table`
     (`<table>`).
   - **ARIA composites (explicit exceptions):** `Menu` (supports interactive descendants),
     `Listbox` (multi/range selection), `TreeView` (levels, expansion, selection), `Tabs` (tab/panel relation),
     `Autocomplete`/`MultiAutocomplete` (filtering + async + chips), `CommandPalette` (combobox and
     listbox inside a native `<dialog>`).
5. **Deterministic Teardown:** Every DOM controller accepts an `AbortSignal`
   (`DialogController`, `AvatarImageController`, `AvatarGroupController`), returns a cleanup
   callback (`bindToastTimer`, `NativeSelectController`, `describeTooltipTrigger`,
   `createMediaQuery.subscribe`, `attachRipple`), or exposes `dispose()`/`disconnect()`
   (`CopyController`, `SearchInputController`, `UploadController`).

## Accessibility, Media Queries & Shared Contract Suites

- **`packages/core/src/a11y.ts:9-59`:**
  - `mergeAriaIds(...values)` deduplicates space-separated ID refs without losing built-in
    helper/error IDs.
  - `syncAriaAttributes(host, control)` uses a `WeakMap` to preserve each native control's
    original `aria-describedby` while dynamically forwarding and removing host `aria-label`,
    `aria-labelledby`, and `aria-describedby`.
  - `describeTooltipTrigger(root, id)` observes focusable descendants (`button`, `a[href]`,
    `input:not([type="hidden"])`, `select`, `textarea`, `[tabindex]`,
    `[contenteditable="true"]`) via `MutationObserver`, attaching and stripping the tooltip ID
    cleanly on disable/unmount.
- **`packages/core/src/media-query.ts:1-26`:** `createMediaQuery(query, fallback = false)` is
  SSR-safe (`typeof window !== 'undefined'`), emits the current match immediately inside
  `subscribe()`, and returns an unsubscribe cleanup. `reducedMotionQuery` defaults to
  `fallback = true` in every adapter's `useReducedMotion()`/`injectReducedMotion()` so optional
  JS animations never flash before browser preferences resolve ([docs/hooks.md](../hooks.md)).
- **Reusable cross-adapter contract test suites (`packages/core/test-support/`):**
`accordion-disabled.ts`, `application-components-contract.ts`, `checkbox-group-contract.ts`,
`date-collection-contract.ts`, `hooks-contract.ts`, `layout-components-contract.ts`,
`media-query-contract.ts`, `pagination-contract.ts`, `snippet-contract.ts`, and
`command-palette-contract.ts` — shared across
adapter Vitest suites so parity fixes stay locked in across frameworks.

## Key Decision Records

- [2026-11-13-native-html.md](../decisions/2026-11-13-native-html.md) ·
  [2026-11-13-component-accessibility.md](../decisions/2026-11-13-component-accessibility.md) ·
  [2026-11-13-core-lookup-efficiency.md](../decisions/2026-11-13-core-lookup-efficiency.md) ·
  [2026-11-21-cross-adapter-dialogs.md](../decisions/2026-11-21-cross-adapter-dialogs.md) ·
  [2026-11-22-media-query-hooks.md](../decisions/2026-11-22-media-query-hooks.md) ·
  [2026-12-02-adapter-parity-fixes.md](../decisions/2026-12-02-adapter-parity-fixes.md) ·
  [2026-12-22-component-and-hook-expansion.md](../decisions/2026-12-22-component-and-hook-expansion.md) ·
  [2026-12-24-command-palette.md](../decisions/2026-12-24-command-palette.md)
