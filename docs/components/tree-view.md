# TreeView

A hierarchical list in every adapter: `um-tree-view` in Web, `TreeView` in Remix, React, Vue, Svelte, and Solid, and `UmTreeView` in Angular. Import it from the main export or the `/tree-view` subpath. `TreeState` and `TreeController` in `@umstack/core` own the behavior. It follows the [WAI-ARIA tree view pattern](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/).

```tsx
<TreeView
  label="Course files"
  items={[
    { value: 'lessons', label: 'Lessons', children: [{ value: 'intro', label: 'Introduction' }] },
    { value: 'archive', label: 'Archive', hasChildren: true },
  ]}
  selectionMode="multiple"
  defaultExpandedKeys={['lessons']}
  loadChildren={(item, { signal }) => fetchChildren(item.value, signal)}
/>
```

## Items

`items` is nested data. Each item has a `value`, a `label`, and optional `description`, `textValue` (type-ahead text), `disabled`, `children`, and `hasChildren`. A `value` must be unique in the whole tree, because expansion and selection use it. A repeated value is ignored after its first use.

Visible items render as one flat list with `aria-level`, `aria-posinset`, and `aria-setsize`, so markup does not nest. Style the depth with `--tree-view-level`.

`renderItem(item, row)` replaces the label and description. Vue uses the `item` slot, Svelte a `renderItem` snippet, and Angular an `<ng-template #item let-item let-row="row">`. Do not put buttons, links, or fields inside: a tree item has no inner tab stops. If one is there anyway, it keeps its own clicks and keys.

## State

| | Uncontrolled | Controlled | Change |
| --- | --- | --- | --- |
| React, Remix, Solid | `defaultExpandedKeys`, `defaultSelectedKeys` | `expandedKeys`, `selectedKeys` | `onExpandedChange(keys)`, `onSelectionChange(keys)` |
| Vue | same | same, or `v-model:expanded-keys`, `v-model:selected-keys` | `@expanded-change`, `@selection-change` |
| Svelte | same | `bind:expandedKeys`, `bind:selectedKeys` | `onExpandedChange`, `onSelectionChange` |
| Angular | same | `[expandedKeys]`, `[selectedKeys]`, or `[(...)]` | `(expandedKeysChange)`, `(selectedKeysChange)` |
| Web | `expanded-keys`, `selected-keys` (JSON), their `default-` forms for the first render, or the matching properties | assign the property in the event handler | `um-expanded-change`, `um-selection-change` |

Every adapter also reports activation by click, Enter, or Space: `onAction(key)`, `@action`, `(action)`, or `um-action`.

Svelte updates the bound value itself. To refuse a change, use a function binding: `bind:selectedKeys={() => keys, next => { … }}`. Angular inputs compare by reference, so pass a new array instead of changing one in place.

Selecting a parent does not select its children. Selected keys stay selected when their branch closes, and keys in branches that are not loaded yet are kept. Ranges and select-all cover visible items only.

## Loading children

Set `hasChildren: true` and leave out `children`. When the branch is open and visible, `loadChildren(item, { signal })` is called and its parent gets `aria-busy`. The result is kept while the item stays in the tree, so closing and opening does not load again. `signal` aborts when the item or the tree is removed.

A rejected promise shows a focusable row with `errorContent`. Activating it, or closing and opening the branch, tries again. A branch that loads no children becomes a leaf.

Without `loadChildren`, an open branch shows the loading row until the owner supplies `children`. To refresh a loaded branch, supply its `children` in `items`.

`loadingContent`, `loadedContent`, `errorContent`, and `emptyContent` replace the English messages. A status region announces them together with the item label.

## Keyboard

| Key | Result |
| --- | --- |
| Up, Down, Home, End | Move through visible items without wrapping |
| Right | Open a closed branch, or move to its first child |
| Left | Close an open branch, or move to the parent |
| Enter, Space | Select the item. Without a selection mode, open or close the branch |
| `*` | Open all branches on the same level |
| A letter | Move to the next visible item that starts with the typed text |
| Shift + Up, Down, Home, End, Space, or click | Select a range (multiple selection) |
| Ctrl or Cmd + A | Select or clear all visible items (multiple selection) |

Left and Right swap in right-to-left text. The tree has one tab stop: the last focused item, then the first selected one, then the first item. When the focused item disappears, focus moves to its closest remaining parent, or to the empty message when no items are left.

Disabled items can be focused, so their state can be read out, but they cannot be selected, activated, opened, or closed.

## Known limitation

With a selection mode, activating a row selects it, and only the arrow control or the arrow keys open a branch. The arrow control is hidden from assistive technology, so a touch screen reader without a keyboard may have no way to open a branch. Until that is settled, offer another way, such as `expandedKeys` driven by a button outside the tree, or a tree without a selection mode.

## Not included

Drag and drop, checkboxes that select children, and virtualization. Every visible item is in the document, so keep large branches closed.
