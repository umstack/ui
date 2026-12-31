# TransferList

`TransferList` moves items between an "available" and a "chosen" list. It is available in every adapter from the main export and the `/transfer-list` subpath (`UmTransferList` in Angular, `um-transfer-list` in Web Components). See the [generated guide](transfer-list/AGENTS.md) for one example per framework.

## Value

`items` holds every item: a unique `value`, a `label`, and optional `description` and `disabled`. The value is the list of chosen values in order. Newly moved items go to the end; removed ones return to their place in `items`.

`value` is controlled: a move calls `onValueChange` (`update:value` and `valueChange` in Vue, `valueChange` in Angular), and the owner supplies the accepted value. If the owner refuses, the lists, the selection, and the focus stay as they were. Use `defaultValue` for uncontrolled state. Web Components have no controlled mode: read or assign `.value`, and listen for `um-value-change` with `event.detail.value`.

A chosen value without an item is kept and submitted but not shown, because its item may load later.

## Search and selection

- Each list has its own search over labels and descriptions. It ignores case, accents, and apostrophes, as in CommandPalette. `searchable={false}` removes it (`searchable="false"` in Web Components).
- **Select all covers only the items the search shows.** Items hidden by the search are neither selected nor cleared by it, and its label changes to "Select all shown".
- A selection survives a new search, so people can collect items from several searches and move them together. The count says how many selected items are not shown.
- Disabled items stay in their list. They cannot be selected or moved, but the arrow keys reach them. Other items can still be moved past them.

## Keyboard

Each list is one tab stop and follows the ARIA [listbox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/) with multiple selection.

| Key | Action |
| --- | --- |
| Up, Down, Home, End, or a letter | Go to an item |
| Space | Select or clear the item |
| Shift with Up, Down, Home, or End | Extend the selection |
| Shift+Space | Select everything from the last selected item to this one |
| Ctrl+A or Cmd+A | Select or clear all shown items |
| Enter | Move the selected items, or the current one when none is selected |
| Alt+Up, Alt+Down | Reorder in the chosen list, when `reorderable` |

## Focus and announcements

After a move, focus goes to the list the items came from, at the item that took their place, so several moves need no travelling. When that list has nothing left to show, focus goes to the other list. If a controlled owner accepts a move after the user has already gone on, the move is only announced. After reordering, focus stays where it was. A button with nothing to do uses `aria-disabled` and keeps the focus.

A polite live region announces moves, new positions, and the number of matches. Built-in text follows the [language of the page](./localization.md) and is English without a language pack. `labels` replaces single texts (a property in Web Components). Counts and announcements are functions, so a language can use its own plural forms.

## Reordering during a search

Shown items trade places among themselves, and hidden items keep their exact positions.

## Forms and validation

`name` submits one field for each chosen value, in order. `required`, `disabled`, `readOnly`, and native reset work as in the other fields. A missing choice blocks native submission and focuses the "select all" box of the available list, which also names the error. `errorMessage` marks the field invalid but does not block submission. `validationBehavior="aria"`, or a form with `novalidate`, shows messages without blocking.

Form fields are created in the browser, as in MultiAutocomplete. A form sent before the page's script has loaded does not contain the choice.

## Layout

The lists stand side by side from 34rem of *component* width and stack below that, for example on a phone or in a narrow dialog. The move buttons point along the current layout and follow the text direction. Rows and buttons are at least 2.75rem high on touch screens.

## Limits

No drag and drop, virtualization, or custom item content. Every shown item is a DOM node, so filter very long lists on the server.
