# Add TransferList to every adapter

Date: 2026-12-25

The owner asked for a transfer list with search, select all shown, moving by button and keyboard, optional ordering, counts, disabled items, and a phone layout. After a move, focus must go to a sensible place and the result must be announced. "Select all" must apply only to items the search shows. The other choices below are the agent's defaults.

## Decision

- `packages/core/src/transfer-list.ts` holds `TransferListState` (value, selection, search, order, render model) and `TransferListController` (events, form values, focus, announcements). The seven adapters only render `state.view`.
- **Two ARIA listboxes, not rows of checkboxes.** The [listbox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/) covers this case, including [lists that exchange options](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/examples/listbox-rearrangeable/). Checkboxes would make every item a tab stop. `select multiple` cannot show descriptions and works differently on touch. Search, select-all, and buttons are native.
- **The list keeps the focus and names its active row** (`aria-activedescendant`). Moving an item removes its element, so focus on the row would be lost in every framework.
- `CollectionController` is not reused: it puts focus on rows and skips disabled ones. `CollectionTypeahead`, `foldSearchText`, and `Announcer` are reused.

## Reasoning and boundaries

- **Focus stays on the source side after a move**, next to the gap. People usually move several items in a row. It goes to the other list only when nothing shown is left. The selection is not carried over, so a second press cannot move items back.
- **Focus and announcement wait for the owner.** A controlled owner may refuse or save first. If the user has gone on by then, the change is announced but focus is not taken. A move counts as accepted when the moved values are on their new side, because an owner may store them in its own order.
- **The selection survives a search.** Clearing it would make collecting from several searches impossible. To keep this honest, the count reports selected items that are not shown.
- **Reordering during a search** moves items only among the shown slots. Moving relative to hidden items would look as if nothing happened.
- **Move buttons use `aria-disabled`**, so a focused button does not lose the focus. A disabled or read-only field uses `disabled`.
- **The required message is attached to the "select all" box** of the available list. It is a visible native control next to the solution, so no hidden focus target is needed. An empty chosen list is hidden and cannot carry the message alone.
- **Unknown chosen values are kept.** Dropping them could delete saved data while items are still loading.
- **Layout uses a container query**, so it also stacks in a narrow dialog on a wide screen.

Left out: drag and drop, virtualization, custom item content, a maximum number of items, and "move all" (select all, then move).

## Verification

Core unit tests cover selection, search, ranges, order, and ownership. One shared contract (`packages/core/test-support/transfer-list-contract.ts`) runs against the real renderer of each adapter. Web skips the controlled-owner case because it has no controlled mode.

A read-only accessibility review of the code found nine defects, all fixed. Contract or unit tests cover the behavior; the CSS contrast and required-mark changes have none.

No browser was run. The visual scene (`playground/visual/scenes/transfer-list.tsx`) has no committed images yet, so `pnpm test:visual` fails until `pnpm test:visual --update -g transfer-list` has been run and the images reviewed. Layout, the container query, arrow directions, right-to-left, dark theme, forced colors, scrolling to the active row, touch, and screen-reader output are unverified.
