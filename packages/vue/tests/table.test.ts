import { createApp, h, nextTick, ref, type VNode } from 'vue'
import { afterEach, expect, it, vi } from 'vitest'
import Table from '../src/Table.vue'
import TableBody from '../src/TableBody.vue'
import TableCell from '../src/TableCell.vue'
import TableColumn from '../src/TableColumn.vue'
import TableHeader from '../src/TableHeader.vue'
import TableRow from '../src/TableRow.vue'

let cleanup = () => {}
afterEach(() => { cleanup(); document.body.replaceChildren() })

function mount(render: () => VNode, tag: 'table' | 'div' = 'table') {
  const container = document.createElement(tag)
  document.body.append(container)
  const app = createApp({ render })
  app.mount(container)
  cleanup = () => app.unmount()
  return container
}

it('shows the empty table content while the default slot renders no rows', async () => {
  const names = ref<string[]>([])
  const container = mount(() => h(TableBody, { colSpan: 2 }, {
    default: () => names.value.map(name => h('tr', { key: name }, h('td', name))),
    empty: () => 'No users',
  }))
  const empty = container.querySelector<HTMLTableCellElement>('.table-empty')
  expect([empty?.textContent, empty?.colSpan]).toEqual(['No users', 2])
  names.value = ['Olena']
  await nextTick()
  expect(container.querySelector('.table-empty')).toBeNull()
  expect(container.querySelectorAll('tbody tr')).toHaveLength(1)
})

it('spans table cells and headers over the requested columns', () => {
  const row = mount(() => h('tr', [h(TableColumn, { colSpan: 3 }), h(TableCell, { colSpan: 2 })]))
  expect([...row.querySelectorAll<HTMLTableCellElement>('th, td')].map(cell => cell.colSpan)).toEqual([3, 2])
})

it('renders sortable TableColumn headers as native buttons with aria-sort and emits sort', async () => {
  const onSort = vi.fn()
  const onSubmit = vi.fn((event: Event) => event.preventDefault())
  const direction = ref<'asc' | 'desc' | undefined>(undefined)

  const container = mount(() => h('form', { onSubmit }, [
    h(Table, { ariaLabel: 'Courses' }, {
      default: () => h(TableHeader, {}, {
        default: () => h(TableRow, {}, {
          default: () => [
            h(TableColumn, { sortable: true, sortDirection: direction.value, onSort }, { default: () => 'Title' }),
            h(TableColumn, {}, { default: () => 'Department' }),
          ],
        }),
      }),
    }),
  ]), 'div')

  const [titleHeader, deptHeader] = [...container.querySelectorAll<HTMLTableCellElement>('th')]
  expect(titleHeader!.getAttribute('aria-sort')).toBe('none')
  expect(deptHeader!.getAttribute('aria-sort')).toBeNull()
  expect(deptHeader!.querySelector('button')).toBeNull()

  const button = titleHeader!.querySelector<HTMLButtonElement>('button.table-sort-button')
  expect(button).not.toBeNull()
  expect(button!.type).toBe('button')
  expect(button!.textContent).toBe('Title')

  button!.click()
  expect(onSort).toHaveBeenLastCalledWith('asc')
  expect(onSubmit).not.toHaveBeenCalled()

  direction.value = 'asc'
  await nextTick()
  expect(titleHeader!.getAttribute('aria-sort')).toBe('ascending')
  button!.click()
  expect(onSort).toHaveBeenLastCalledWith('desc')

  direction.value = 'desc'
  await nextTick()
  expect(titleHeader!.getAttribute('aria-sort')).toBe('descending')
  button!.click()
  expect(onSort).toHaveBeenLastCalledWith('asc')
})

it('leaves authored header controls alone when a sortable column has no sort listener', () => {
  const container = mount(() => h(Table, { ariaLabel: 'Courses' }, {
    default: () => h(TableHeader, {}, {
      default: () => h(TableRow, {}, {
        default: () => h(TableColumn, { sortable: true }, {
          default: () => h('button', { type: 'button' }, 'Title'),
        }),
      }),
    }),
  }), 'div')

  expect(container.querySelectorAll('th button')).toHaveLength(1)
  expect(container.querySelector('th')!.getAttribute('aria-sort')).toBe('none')
})
