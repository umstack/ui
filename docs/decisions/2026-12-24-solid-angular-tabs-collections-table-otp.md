# 2026-12-24: Solid 2 and Angular 22 Tabs ID scoping, Listbox/Menu collections, TableColumn sorting, and InputOTP autofill

## Context

Following the React parity pass (`2026-12-24-react-parity-and-performance.md`), `@umstack/solid` and `@umstack/angular` still had four behavioral and accessibility gaps:

1. **Tabs ID collisions**: `Tabs`/`Tab`/`TabPanel` in Solid and `UmTabs`/`UmTab`/`UmTabPanel` in Angular hardcoded unscoped `tab-${key}` / `panel-${key}` DOM IDs, colliding whenever multiple Tabs instances on a page shared keys, and did not encode special characters in keys.
2. **Listbox and Menu collections**: Both adapters rendered static containers without `CollectionController`, lacking roving tabindex, Arrow/Home/End/RTL navigation, loop control, typeahead, keyed controlled/uncontrolled selection, range/select-all selection, and menu close requests.
3. **TableColumn sorting**: `TableColumn` (Solid) and `UmTableColumn` (Angular) omitted `aria-sort` and provided no sort request callback/output or built-in sort button.
4. **InputOTP first-cell `maxLength`**: Cell 0 hardcoded `maxlength`/`maxLength` to `1`, truncating browser `autocomplete="one-time-code"` autofill to one digit.

## Decisions

1. **Tabs instance-scoped IDs**:
   - **Solid (`packages/solid/src/tabs.tsx`)**: Added optional `id?: string` on `Tabs` (forwarded to the root `.tabs` element) and SSR-safe `createUniqueId()` fallback in `TabsContext`. `Tab` and `TabPanel` emit `${baseId}-tab-${encodeURIComponent(id)}` and `${baseId}-panel-${encodeURIComponent(id)}` (retaining `tab-*`/`panel-*` standalone).
   - **Angular (`packages/angular/src/tabs.component.ts`)**: Added a root-scoped `@Injectable({ providedIn: 'root' })` `TabsIdGenerator` (SSR-safe per Angular application/request injector) and optional `id` input on `UmTabs` (with host `'[attr.id]': 'null'` so `<um-tabs id="billing">` does not duplicate the `id` on both host and inner `.tabs`). `UmTab` and `UmTabPanel` inject `UmTabs` optionally and encode `tabId` with `encodeURIComponent`.

2. **Listbox and Menu backed by `@umstack/core` `CollectionController`**:
   - Added internal `packages/solid/src/collection.ts` (`useCollection`, `useCollectionItem`) and `packages/angular/src/collection.ts` (`bindCollection`, `COLLECTION_CONTEXT`, `CollectionItemIdGenerator`).
   - Preserved authored `selected` display state without a `selectionMode`, always read latest handlers/outputs, picked up dynamic selection/`disabledKeys` and `Show`/`For` or `@if`/`@for` item changes via both reactive sync and `MutationObserver`, kept standalone item behavior intact, ensured item click handlers run once for mouse and once for Enter/Space, and blocked disabled items (via item `disabled` or collection `disabledKeys`).
   - **Angular controlled/uncontrolled API**: `UmListbox` and `UmMenu` expose `selectedKeys = input<Iterable<string> | undefined>(undefined)` and `selectedKeysChange = output<string[]>()` so `[(selectedKeys)]` works while omitting `[selectedKeys]` stays uncontrolled (seeded by `defaultSelectedKeys` or item `[selected]`).
   - **Solid single-read JSX slots**: Switched `ListboxItem` and `MenuItem` optional JSX slots (`startContent`, `endContent`, `description`, `icon`) and `TableColumn`/`TableBody` content to `<Show>` callback accessors / `children()` so JSX props are never evaluated twice.

3. **TableColumn sorting**:
   - **Solid (`packages/solid/src/table.tsx`)**: Added `onSort?: (direction: 'asc' | 'desc') => void` and `aria-sort` (`ascending` | `descending` | `none`, omitted when not sortable). Renders `<button type="button" class="table-sort-button">` only when `sortable && Boolean(props.onSort)` so authored header buttons are never nested.
   - **Angular (`packages/angular/src/table.component.ts`)**: Angular `output()` cannot reliably report whether a listener is attached, so `UmTableColumn` adds an explicit `sortButton = input(false)` opt-in alongside `sortable` and `sort = output<'asc' | 'desc'>()`. Only when both `sortable()` and `sortButton()` are true does `UmTableColumn` wrap projected content (via `<ng-template>` + `NgTemplateOutlet`) in `<button type="button" class="table-sort-button">`; leaving `sortButton` false preserves authored header controls without nesting. `aria-sort` is set identically (`ascending` | `descending` | `none` | `null`).

4. **InputOTP first-cell `maxLength`**:
   - Updated cell 0 to `resolvedLength()` while cells `1..n-1` stay at `1` in both `packages/solid/src/input-otp.tsx` and `packages/angular/src/input-otp.component.ts`. Existing multi-digit distribution, non-digit rejection, single `onComplete`/`complete` emission per code, hidden named input, and form reset behavior remain intact.

## Review changes before merging

- **One synchronization per change.** Every item used to synchronize the whole collection itself, so adding 40 items ran 79 (Solid) and 40 (Angular) full synchronizations. Items no longer synchronize at all: the collection's `MutationObserver` already watches item insertion, removal, text, and the `data-*` attributes that carry `value`, `textValue`, `selected`, and `disabled`, and handles any number of changed items in one batch before the next paint. Tests cap this at four updates per change.
- **Authored state in the first HTML.** Items inside a collection now render `selected` and `disabled` state and a tab stop before the controller starts, as React, Vue, and Svelte do, so server-rendered markup is correct without JavaScript.
- Angular items listen for `collectionaction` in the template and share `clickItemFromKeyboard`, which replaces the constructor code duplicated in `UmListboxItem` and `UmMenuItem`.
- Angular inputs compare by reference, so changing a `selectedKeys` or `disabledKeys` array in place is not detected. Pass a new array or set.

## Affected Boundaries

- `packages/solid/src/{tabs,collection,listbox,menu,table,input-otp}.ts(x)` and `packages/solid/tests/*`
- `packages/angular/src/{tabs,listbox,menu,table,input-otp}.component.ts`, `packages/angular/src/collection.ts`, and `packages/angular/tests/*`
- `packages/solid/AGENTS.md`, `packages/angular/AGENTS.md`
- `scripts/component-examples/navigation.mjs`, regenerated `docs/components/{listbox,listbox-item,listbox-section,menu,menu-item,menu-section,menu-divider}/AGENTS.md`, and `docs/components/collections.md`
- No changes to `packages/core` or other framework adapters.

## Verification Limits

- All unit and component tests run under Vitest + jsdom (`@umstack/angular` tests exercise the compiled `dist/` bundle); no Playwright/browser E2E automation was run.
- Real browser SMS/OS `one-time-code` autofill, visual sort indicator layout, CSS focus rings, and screen-reader announcements require manual/browser verification.
