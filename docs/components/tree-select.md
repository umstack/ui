# TreeSelect

A form field that opens a [TreeView](tree-view.md) to choose one or several items, for example a faculty, department, or group. It is available in every adapter from the main export and the `/tree-select` subpath (`UmTreeSelect` in Angular, `um-tree-select` in Web Components). See the [generated guide](tree-select/AGENTS.md) for one example per framework.

`items`, `disabledKeys`, `defaultExpandedKeys`, and `loadChildren` work as in TreeView.

## Value

The value is a list of item values: `selectedKeys` (controlled), `defaultSelectedKeys` (uncontrolled), and `onSelectionChange(keys)`. Vue also has `v-model:selected-keys`, Svelte `bind:selectedKeys`, and Angular `[(selectedKeys)]`. Web Components have no controlled mode: read or assign `.selectedKeys`, and listen for `um-selection-change`. A single choice is a list with one value.

With `selectionMode="multiple"`, items are check boxes, and **a parent stands for everything inside it**:

- Ticking a parent ticks all enabled items inside it, also those in closed branches and those hidden by a search. If some are ticked already, the first press ticks the rest and the next one clears them.
- A parent is ticked when everything inside it is, and shows a dash when only a part is.
- The value holds the highest fully ticked items. A ticked faculty is `['science']`, never a list of its groups. Clearing one group changes it to the departments and groups that are left.
- A disabled item, and everything inside it, keeps its state when a parent is pressed. A parent with an unticked disabled item is therefore never fully ticked.
- Any equivalent list may be supplied, such as all children of a parent. It is shown and submitted in the short form, and `onSelectionChange` always reports the short form.

The receiving server must expand a parent to its contents. In return, the value stays small, needs no loaded branches, and includes groups that are added later.

`independentSelection` turns this off: every item is ticked and submitted on its own.

## Loading

A branch with `hasChildren` loads when it is opened in the popup. Nothing loads while the popup is closed. Ticking a branch before it loads is allowed: the value holds the branch, and its children are ticked when they arrive.

Selected values that are not in the tree yet are kept and submitted. Pass `valueLabels` (`{ 'law-21': 'Group LAW-21' }`) to show their names; otherwise the raw value is shown. Their parent cannot show a dash until it is loaded.

## Search

`searchable` adds a field above the tree. An item matches when its `label` or `textValue` contains every typed word, ignoring case and accents. Parents of a match stay visible and open, and a match can be opened to see what is inside it. Clearing the search restores the branches that were open before.

Search covers loaded items only. For very large structures, supply all items or keep the upper levels loaded.

## Form

A hidden native `select` carries the value, so `name`, `required`, `disabled`, reset, and `FormData` behave as in the browser. With several choices the form gets one entry per value (`formData.getAll(name)`) and none when empty. A single choice submits an empty string when empty, like a native select.

A read-only field does not open, stays focusable, and is submitted. `errorMessage` marks the field invalid but does not block submission. `validationBehavior="aria"`, or a form with `novalidate`, shows messages without blocking.

## Keyboard

| Where | Key | Result |
| --- | --- | --- |
| Field | Enter, Space, Up, Down | Open. Focus moves to the search field, or to the first choice in the tree |
| Search | Down, Enter | Move to the first match |
| Tree | Enter, Space | Choose. A single choice also closes the popup |
| Tree | Ctrl or Cmd + A | Tick or clear all visible items; while searching, only the matches |
| Popup | Escape | Close and return focus to the field |

All other keys are those of TreeView. On touch screens the search field does not take focus by itself, because the keyboard would cover the tree.

## Accessibility

The field follows the [combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) with a dialog popup, and the popup the [tree view pattern](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/) with `aria-checked`, including `mixed`. The number of matches, an empty result, and loading are announced.

Built-in text follows the [language of the page](./localization.md) and is English without a language pack. `labels` replaces single texts (a property in Web Components). `labels.matches` is a function, so it can use the plural forms of the language.

## Not included

Chips for the choices, a limit to items without children, server search, custom item content, and virtualization.
