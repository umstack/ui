# Add RichSelect and VirtualTable

Date: 2026-12-31

## Decision

The owner asked for a rich select and a virtualized table. Both are new components in core and all seven adapters, with no new runtime dependency. How to use them: [rich select](../components/rich-select.md), [virtual table](../components/virtual-table.md). The agent chose the details below, not the owner.

### RichSelect

- **A new component, not an option of `Select`.** `Select` is the native element. `styledPicker` can only colour its list, and only in Chrome and Safari. Pictures and several choices would turn it into another control for everybody.
- **It shares the look, search, and form code of the country and language pickers, not their state.** Their state knows one value and always has a search field. The styles are the same file, `catalog-picker.css`, so a change of one field reaches all.
- **Options are data.** Slots for custom options exist differently in each framework, and a link or button inside an option breaks the listbox pattern.
- **Values that the list does not have stay**, as in the other pickers.

### VirtualTable

- **A new component, not an option of `Table`.** The rows of `Table` are written by the application, so the library cannot leave them out. Here rows are data and core draws them.
- **All rows have one height.** Different heights need measuring while scrolling. That moves the scroll bar under the pointer and costs the speed for which the component exists.
- **Column widths are fixed**, because widths from the content would change with the rows in view.
- **The order and the keys are computed once per list.** The list is compared by identity and length. Comparing the content would cost as much as sorting. `PivotTable` computes again after every update, which is right for its small tables.
- **`h()` is now public** in `@umstack/core`, for cells with other content than text. It cannot describe raw HTML, so text in the data stays text.
- **No "select all" while rows are missing.** It could cover only the rows that have arrived, and a person would delete or approve less than they think.

## Verification

Unit tests in core, one shared contract per component in core and all seven adapters, and the shared view contract (server HTML, hydration, markup in the data stays text). No browser run: those need the owner's request. Scroll speed was not measured in a real browser. The visual scenes exist without images.
