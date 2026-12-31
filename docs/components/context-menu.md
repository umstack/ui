# ContextMenu

A menu for a right click on an area of the page. Every adapter has it in the main export and the `/context-menu` subpath (`UmContextMenu` in Angular, `um-context-menu` in Web Components). See the [generated guide](context-menu/AGENTS.md) for one example per framework.

The menu is a shortcut. Many people never try a right click, so offer the same actions with a visible button, for example with Dropdown.

## How it opens

| Input | Where the menu opens |
| --- | --- |
| Right click | At the pointer |
| A finger that stays for half a second | At the finger. The press does not click as well |
| Shift+F10 or the menu key | Below the focused element |

The menu of the browser stays in text fields, with Shift and a right click, and when the component is `disabled`. The area needs something that takes focus, such as a link in each row. Without it the keyboard cannot open the menu.

## Items

Items are data: a `key` that is unique in the whole menu, a `label`, and optionally `icon`, `shortcut`, `danger`, `disabled`, `separator` (a line above), `checked` (an item that turns on and off), and `items` (a submenu). `shortcut` is only shown; [`useHotkey`](../hooks.md) makes it work. All texts are shown as text, never as HTML.

`onAction({ key, target })` gets the item and the element that was pressed. Wrap a whole table once and find the row with `target.closest('tr')`. The menu closes first, so an action can open a dialog.

## Keyboard in the menu

| Key | Result |
| --- | --- |
| Up, Down, Home, End | Move over the items that can be used |
| A letter | Go to the next item that starts with it |
| Enter, Space | Run the action or open the submenu |
| Right, Left | Open and close a submenu. In a right-to-left page they change places |
| Escape | Close the submenu, or the menu, and return |
| Tab | Close the menu |

It also closes with a press outside, when the page scrolls, and when the window changes its size or loses focus.
