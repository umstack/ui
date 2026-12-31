# VirtualTable

A table that keeps only the rows in view in the page. It scrolls as fast with a hundred thousand rows as with a hundred. Every adapter has it in the main export and the `/virtual-table` subpath (`UmVirtualTable` in Angular, `um-virtual-table` in Web Components). See the [generated guide](virtual-table/AGENTS.md) for one example per framework.

## Limits to know first

- Every row has the same height (`rowHeight`) and one line of text. Longer text is cut and shown in the tooltip. For text that people have to read, use Table with Pagination.
- The search of the browser (Ctrl or Cmd + F) and printing see only the rows in the page. Put a filter above the table, and print from another view.
- A browser cannot draw an element of any height. Firefox stops at about 17.8 million pixels, which is about 440,000 rows of 40 pixels.

## Rows and columns

`rows` is a list of plain records. `rowKey` names the field with their identity (`id` by default) or reads it. The order is computed once per list, so pass a new list when values change.

The first column names each row for screen readers and checkboxes, so it must have text. `format` writes the text of a cell; without it numbers and dates follow the language of the page. `href` makes a link, for http, https, and relative addresses only. `render` puts in other content, such as a chip:

```ts
import { h } from '@umstack/core'

const status = {
  key: 'status',
  label: 'Status',
  format: (value: unknown) => String(value),
  render: row => h('span', { class: 'chip', 'data-color': 'success' }, row.status),
}
```

The content is a description, not a component: it has no event handlers. Use `onRowAction` for an action on a row. In Vue, Angular, and Web set `rowActions` as well.

Columns without a `width` share the space that is left.

## Sorting

A column with `sortable` has a button in its heading. Numbers and dates are compared as numbers, texts in the order of the language (also Ukrainian), and rows without a value are last in both directions. With `manualSort` the owner sorts and gives the rows in the new order. It is on by itself when `rowCount` is set, because an order of some of the rows would be wrong.

## Selection

`selectionMode="multiple"` adds a checkbox to each row and one for all. Shift selects a range, also over rows that are not in the page. While rows are missing there is no checkbox for all, because it could only cover those that have arrived.

## Rows that load on demand

Set `rowCount` to the number of all rows. `onRangeChange({ start, end })` says which places are in the page, and `end` is the first place after them. Put the rows that arrive into a list at their places and pass a new list; a gap shows "Loading…".

```tsx
const [rows, setRows] = useState<(Payment | undefined)[]>([])

<VirtualTable
  label="Payments"
  columns={columns}
  rowCount={total}
  rows={rows}
  onRangeChange={async ({ start, end }) => {
    const page = await loadPayments(start, end)
    setRows(current => {
      const next = [...current]
      page.forEach((row, index) => { next[start + index] = row })
      return next
    })
  }}
/>
```

It is called for every new range while a person scrolls, so skip ranges that you have and cancel requests that are no longer needed.

## Accessibility

It is a native `table` with `aria-rowcount` and `aria-rowindex`, so a screen reader says "row 500 of 10,001" although most rows are not in the page. The scroll area takes focus, and the arrow keys, Page Up, and Page Down scroll it. When a focused row scrolls out of the page, focus moves to the scroll area and scrolling goes on.
