# Kanban

A board of columns and cards in every adapter: `um-kanban` in Web, `Kanban` in Remix, React, Vue, Svelte, and Solid, and `UmKanban` in Angular. Import it from the main export or the `/kanban` subpath. `KanbanState` and `KanbanController` in `@umstack/core` own the behavior.

```tsx
const [columns, setColumns] = useState([
  { value: 'todo', label: 'To do', cards: [{ value: 'outline', label: 'Write the outline', description: 'Olena' }] },
  { value: 'review', label: 'Review', limit: 2, cards: [] },
])

<Kanban label="Course preparation" columns={columns} onMove={move => setColumns(moveKanbanCard(columns, move))} />
```

## Data

A column has a `value`, a `label`, `cards`, and an optional `limit`. A card has a `value`, a `label`, and optional `description` and `disabled`. Column values are unique on the board, and so are card values. A repeated value is ignored after its first use.

The board never changes `columns`. It reports a move, and the owner supplies new columns. `moveKanbanCard(columns, move)` returns them without changing the old ones. Every adapter exports it.

## Accept or refuse a move

| | Event | Answer later |
| --- | --- | --- |
| React, Remix, Svelte, Solid | `onMove(move)` | return a promise, or `move.waitUntil(promise)` |
| Vue | `@move` | `move.waitUntil(promise)` |
| Angular | `(move)` | `move.waitUntil(promise)` |
| Web | `um-move`, with the move in `event.detail` | `event.detail.waitUntil(promise)` |

`move` has `card`, `from`, `to`, `fromIndex`, and `index`. `index` is the position in the target column, counted without the moved card.

- **Accept:** supply columns with the card in its new place.
- **Refuse:** leave `columns` as they are. The card returns, and the board says so.
- **Answer later:** the card stays in its new place, marked with `data-pending`, until the promise settles. Then `columns` decide. A rejected promise only ends the wait, so handle its error yourself.

```tsx
onMove={async move => {
  if (await save(move)) setColumns(current => moveKanbanCard(current, move))
}}
```

Supply the new columns before the promise settles. Otherwise the card goes back first and the board reports a refusal. Call `waitUntil` while the event is being handled, not after an `await`.

Other cards can move while one is waiting. A waiting card cannot move again.

## Limits

A column with `limit` cards accepts no more. Dragging fades it, arrow keys skip it and say that it is full, and the menu disables it. Cards can still be reordered in it or leave it. The limit counts waiting cards. The owner's data may exceed a limit; the board then shows it in the danger color.

## Moving cards

- **Mouse and pen:** drag from anywhere on the card except its links, buttons, and fields.
- **Touch:** drag by the handle. The rest of the card scrolls the page.
- **Menu:** the button with three dots offers up, down, and every other column. A chosen column receives the card at its end. A plain click on the handle opens the same menu.
- **Keyboard**, on the handle:

| Key | Result |
| --- | --- |
| Arrow keys, Home, End | Go to another card |
| Space, Enter | Pick up the card, or drop it |
| Arrow keys, Home, End with a card picked up | Choose a place |
| Escape | Put the card back |

Left and Right swap in right-to-left text. Leaving the handle also cancels. The board has one tab stop for the active card's handle and one for its menu button. While a card is being moved it stays where it is, and a line shows the new place.

## Accessibility

- There is no WAI-ARIA pattern for a board. Columns are named groups with a heading and a list, and the controls are buttons. "Move to…" follows the [menu button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/) and is the alternative that [WCAG 2.5.7 Dragging Movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements) requires.
- Every step and result is announced. After a move, focus stays on the same button of the moved card.
- Set `label`, and `headingLevel` to fit the page. The default is 3.
- A disabled card keeps focusable buttons that say it cannot be moved.
- `labels` replaces every text. Entries that include names and numbers are functions, so each language can use its own word forms.

## Custom cards

`renderCard(card, view)` replaces the label and description. Vue uses the `card` slot, Svelte a `renderCard` snippet, and Angular an `<ng-template #card let-card let-view="view">`. Links, buttons, and fields inside keep their own clicks and keys. Keep `label` meaningful, because it names the card in buttons and announcements.

## Styling

`--kanban-column-size` (16rem) and `--kanban-column-max-size` (24rem) set the column width. `--kanban-list-max-size` makes long columns scroll. Set them on the board or a parent. `um-kanban` is inline by default, so give it `display: block`.

`readOnly` hides the handles and menus.

## Not included

Moving columns, moving several cards at once, dragging between boards, collapsing columns, and virtualization.

## Verification boundary

`packages/core/test-support/kanban-contract.ts` runs against every adapter in jsdom with a stubbed layout. It does not prove real dragging, scrolling, touch, or screen-reader output.
