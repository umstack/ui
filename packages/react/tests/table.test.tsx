import { act, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '../src/table.js'

let cleanup = async () => {}
beforeEach(() => { (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true })
afterEach(async () => { await cleanup(); document.body.replaceChildren() })

async function mount(content: ReactNode) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  cleanup = async () => act(() => root.unmount())
  const draw = async (next: ReactNode) => act(() => root.render(next))
  await draw(content)
  return { container, draw }
}

it('shows the empty table content while the mapped rows are empty', async () => {
  const table = (names: string[]) => (
    <Table>
      <TableBody emptyContent="No users" colSpan={2}>
        {names.map(name => <TableRow key={name}><TableCell>{name}</TableCell></TableRow>)}
      </TableBody>
    </Table>
  )
  const { container, draw } = await mount(table([]))
  const empty = container.querySelector<HTMLTableCellElement>('.table-empty')
  expect([empty?.textContent, empty?.colSpan]).toEqual(['No users', 2])
  await draw(table(['Olena']))
  expect(container.querySelector('.table-empty')).toBeNull()
  expect(container.querySelectorAll('tbody tr')).toHaveLength(1)
})

it('renders sortable TableColumn headers as native buttons with aria-sort and invokes onSort', async () => {
  const onSort = vi.fn()
  const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault())
  const renderTable = (direction?: 'asc' | 'desc') => (
    <form onSubmit={onSubmit}>
      <Table aria-label="Courses">
        <TableHeader>
          <TableRow>
            <TableColumn sortable sortDirection={direction} onSort={onSort}>Title</TableColumn>
            <TableColumn>Department</TableColumn>
          </TableRow>
        </TableHeader>
      </Table>
    </form>
  )

  const { container, draw } = await mount(renderTable(undefined))
  const [titleHeader, deptHeader] = [...container.querySelectorAll<HTMLTableCellElement>('th')]

  expect(titleHeader!.getAttribute('aria-sort')).toBe('none')
  expect(deptHeader!.getAttribute('aria-sort')).toBeNull()
  expect(deptHeader!.querySelector('button')).toBeNull()

  const button = titleHeader!.querySelector<HTMLButtonElement>('button')
  expect(button).not.toBeNull()
  expect(button!.type).toBe('button')
  expect(button!.textContent).toBe('Title')

  await act(() => { button!.click() })
  expect(onSort).toHaveBeenLastCalledWith('asc')
  expect(onSubmit).not.toHaveBeenCalled()

  await draw(renderTable('asc'))
  expect(titleHeader!.getAttribute('aria-sort')).toBe('ascending')
  await act(() => { button!.click() })
  expect(onSort).toHaveBeenLastCalledWith('desc')

  await draw(renderTable('desc'))
  expect(titleHeader!.getAttribute('aria-sort')).toBe('descending')
  await act(() => { button!.click() })
  expect(onSort).toHaveBeenLastCalledWith('asc')
})

it('leaves authored header controls alone when a sortable column has no onSort', async () => {
  const { container } = await mount(
    <Table aria-label="Courses"><TableHeader><TableRow>
      <TableColumn sortable><button type="button">Title</button></TableColumn>
    </TableRow></TableHeader></Table>,
  )
  expect(container.querySelectorAll('th button')).toHaveLength(1)
  expect(container.querySelector('th')!.getAttribute('aria-sort')).toBe('none')
})
