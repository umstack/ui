# Menubar

A row of menus for the commands of an editor or another tool, like File, Edit, and View in a desktop program. Every adapter has it in the main export and the `/menubar` subpath (`UmMenubar` in Angular, `um-menubar` in Web Components). See the [generated guide](menubar/AGENTS.md) for one example per framework.

Do not build the navigation of a site from it. Pages are links, and a menu item is not one: use Navbar or MegaMenu.

## Menus and items

`items` is a list of menus: a `key`, a `label`, optionally `disabled`, and `items` in the format of [ContextMenu](context-menu.md#items), with submenus, check marks, icons, and shortcuts. The keys of the items are unique in the whole bar. A menu that is `disabled` or empty stays visible and does not open.

`onAction(key)` gets the chosen item (`um-action` with `{ key }` in Web Components). The menu closes first, so an action can open a dialog. A check mark changes only when the application changes `checked`. `onOpenChange(open)` runs when a menu opens and when the last one closes, not on the way from one menu to the next.

`shortcut` is only shown; [`useHotkey`](../hooks.md) makes it work.

## Mouse and touch

A press opens and closes a menu. While one is open, the mouse opens another one by moving over it. A press outside and a window that loses focus close the menu. In a narrow place the bar continues on the next line.

## Keyboard

The bar is one Tab stop and remembers the last menu.

| Key | On the bar | In a menu |
| --- | --- | --- |
| Left, Right | Previous or next menu. An open menu stays open there | Close or open a submenu, otherwise go to the previous or next menu |
| Down, Enter, Space | Open the menu at the first item | Down: next item. Enter, Space: run the action or open the submenu |
| Up | Open the menu at the last item | Previous item |
| Home, End | First or last menu | First or last item |
| A letter | Next menu that starts with it | Next item that starts with it |
| Escape | Close the menu | Close the submenu, or the menu, and return |
| Tab | Close the menu and go on | Close the menu and go on from the bar |

In a right-to-left page Left and Right change places.
