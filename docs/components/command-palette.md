# CommandPalette

A searchable list of application commands in a native dialog. It is available in every adapter from the main export and the `/command-palette` subpath (`um-command-palette` in Web Components, `UmCommandPalette` in Angular). Runnable examples for each framework are in the [generated guide](command-palette/AGENTS.md).

`CommandPaletteState` and `CommandPaletteController` in `@umstack/core` own matching, highlighting, keyboard, pointer and shortcut behavior. The dialog itself is the shared [DialogController](dialogs.md).

## Commands

Commands are plain data, so the same list works in every framework.

| Field | Meaning |
| --- | --- |
| `value` | Unique key passed to the action callback. A repeated value replaces the earlier command. |
| `label` | Visible text and accessible name. |
| `section` | Heading the command is listed under. Sections appear in the order of their first command. |
| `description` | Secondary text. It is searched, and read as the option's description. |
| `keywords` | Extra search words that are not shown. |
| `shortcut` | Hint in hotkey syntax, such as `mod+shift+n`. The palette shows it but does not bind it. |
| `icon` | SVG path data for a 24×24 outline icon. |
| `children` | Commands of a page that opens instead of running an action. |
| `pageTitle` | Title of that page. Defaults to `label`. |
| `disabled` | Keeps the command visible. The keyboard skips it and it cannot run. |

For another kind of icon use `renderIcon(item)` in React, Remix, Solid and the Web property, the `renderIcon` snippet in Svelte, the `icon` slot in Vue, or `<ng-template #icon let-item>` in Angular.

## Options

| Option | Web attribute | Behavior |
| --- | --- | --- |
| `open`, `defaultOpen` | `open` | Omit `open` to let the palette own its visibility. |
| `hotkey` | `hotkey` | Opens and closes the palette. There is no default. |
| `defaultQuery` | `default-query` | Search text at each opening. The previous query is not kept. |
| `filter` | `filter="false"` or `.filter` | A function replaces the matching. `false` shows `items` as they are. |
| `locale` | `locale` | Locale for letter case. Defaults to the browser's. |
| `loading` | `loading` | Shows progress and announces the loading text. |
| `closeOnSelect` | `keep-open` | Set `closeOnSelect={false}`, or `keep-open`, to run several commands in a row. |
| `label`, `placeholder`, `emptyContent`, `loadingContent`, `closeLabel` | kebab-case | Replace the built-in texts, which follow the [language of the page](./localization.md). |
| `backLabel` | `back-label` | Name of the button that leaves a page. |
| `showRecent`, `maxRecent` | `show-recent`, `max-recent` | Lists the commands that ran last, five by default, while the search is empty. |
| `allowFavorites` | `allow-favorites` | Lets people mark favourites, which come first while the search is empty. |
| `storageKey` | `storage-key` | Keeps recent and favourite commands in `localStorage`. |
| `recentValues`, `favoriteValues` | properties | Set them when you keep the lists yourself. `defaultRecentValues` and `defaultFavoriteValues` only give a start. |
| `recentSectionLabel`, `favoriteSectionLabel` | kebab-case | Headings of the two lists. |
| `favoriteAddLabel(item)`, `favoriteRemoveLabel(item)`, `formatFavorite(item, favorite)` | properties | Texts of the star, and what is announced after a change. |
| `formatResults(count)` | `.formatResults` | Result count that screen readers announce. |

| Event | React, Remix, Solid, Svelte | Vue | Angular | Web |
| --- | --- | --- | --- | --- |
| A command runs | `onAction(value, item)` | `action(value, item)` | `(action)` with `{ value, item }` | `um-action` with `{ value, item }` |
| Visibility request | `onOpenChange(open)` | `update:open`, `openChange` | `(openChange)` | `um-open-change` with `{ open }`, cancelable |
| Search text changes | `onQueryChange(query)` | `queryChange` | `(queryChange)` | `um-query-change` with `{ query }` |
| A page opens or closes | `onPageChange(pages)` | `pageChange` | `(pageChange)` | `um-page-change` with `{ pages }` |
| Recent commands change | `onRecentChange(values)` | `recentChange` | `(recentChange)` | `um-recent-change` with `{ values }` |
| Favourites change | `onFavoriteChange(values)` | `favoriteChange` | `(favoriteChange)` | `um-favorite-change` with `{ values }` |

A controlled owner can refuse a request by keeping `open` unchanged. In Svelte, a one-way `open={value}` still closes locally, as it does for Modal; use a function binding, `bind:open={() => value, requestChange}`, to refuse.

The palette closes and restores focus before the action runs. A dialog that the command opens therefore returns focus to the right element.

## Pages, recent commands and favourites

A command with `children` opens a page with its own list and search. Escape, the back button and Backspace in an empty search go back one page; Escape on the first page closes the palette. Holding Backspace only clears the text. The search on a page looks at that page only.

Shift+Enter marks the highlighted command as a favourite, and so does the star of a row. The star is for the mouse and touch: a screen reader hears the change from Shift+Enter. A command that you removed from `items` also disappears from both lists.

## Opening shortcut

`hotkey` uses the [shared hotkey syntax](../hooks.md). `mod` is Cmd on Apple devices and Ctrl elsewhere, and Ukrainian and other non-Latin layouts work through the physical key. A shortcut without Ctrl, Cmd or Alt, such as `/`, does not fire while the user types in a field. The listener is removed when the palette unmounts or `hotkey` changes.

## Matching

Every word of the query must match the label, a keyword or the description. Results rank by the best match: labels before keywords, keywords before descriptions, and the start of the text before the start of a word and the middle of a word. Equal matches keep the authored order, and sections move together. Section names are not searched.

Matching ignores letter case, accents, stress marks and the apostrophe in all its forms, so `обʼєднати`, `об'єднати` and `обєднати` are the same query. `г` also finds `ґ`. The letters `й` and `ї` stay distinct from `и` and `і`.

When nothing matches, the palette reads the query as typed on the other English or Ukrainian keyboard layout: `ghbdsn` finds `привіт`, and `руддщ` finds `hello`. This needs letters and at least three keys that differ between the layouts, so punctuation, numbers, and one or two letters never match by chance. Autocomplete, TreeSelect, TransferList, and PhoneField do the same.

`commandMatches(item, query, locale)` from `@umstack/core` is the same rule for use inside a custom `filter`, for example to always keep one command visible. A custom filter keeps the authored order.

## Results from a server

Pass `filter={false}`, load on the query event, and set `loading` while a request runs. Cancel or ignore answers that arrive out of order. While loading, the previous results stay visible but none is highlighted, so Enter cannot run a command from the previous query by accident. The arrow keys can still choose one.

## Keyboard and accessibility

Focus stays in the search field, which is a combobox that points to the active option with `aria-activedescendant`. Up and Down wrap, Page Up and Page Down move by ten, and Home and End go to the first and last command. Enter runs the active command. It is ignored during IME composition and while the key is held down. Escape, the backdrop and the close button close the palette, and focus returns to the previous element.

The accessible name of a result is its label. The description is announced as its description, and the shortcut through `aria-keyshortcuts`. A custom icon is decorative.

A status region announces the loading, empty and result-count texts. Hovering with a mouse moves the highlight; touch does not.

## Limits

- The list is not virtualized. For thousands of commands, filter on the server or pass a shorter list.
- Results render after the first opening, not on the server, because shortcut labels depend on the user's platform.
- With a screen reader on a touch screen, favourites cannot be changed: the star is hidden from it, and there is no Shift+Enter.
