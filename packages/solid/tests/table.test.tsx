import { createSignal, flush, For } from 'solid-js'
import { render } from '@solidjs/web'
import type { JSX } from '@solidjs/web'
import { afterEach, expect, it, vi } from 'vitest'
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '../src/table.js'

let cleanup = () => {}
afterEach(() => { cleanup(); document.body.replaceChildren() })

function mount(content: () => JSX.Element) {
  const container = document.createElement('div')
  document.body.append(container)
  cleanup = render(content, container)
  flush()
  return container
}

it('shows the empty table content while the row list is empty and builds each row once', () => {
  const [names, setNames] = createSignal<string[]>([])
  const built = vi.fn()
  const Row = (props: { name: string }) => {
    built()
    return <TableRow><TableCell>{props.name}</TableCell></TableRow>
  }
  const container = mount(() => (
    <Table>
      <TableBody emptyContent="No users" colSpan={2}>
        <For each={names()}>{name => <Row name={name} />}</For>
      </TableBody>
    </Table>
  ))
  const empty = container.querySelector<HTMLTableCellElement>('.table-empty')
  expect([empty?.textContent, empty?.colSpan]).toEqual(['No users', 2])
  setNames(['Olena'])
  flush()
  expect(container.querySelector('.table-empty')).toBeNull()
  expect(container.querySelectorAll('tbody tr')).toHaveLength(1)
  expect(built).toHaveBeenCalledOnce()
})

it('renders sortable TableColumn headers as native buttons with aria-sort and invokes latest onSort once without duplicating children', () => {
  const firstSort = vi.fn()
  const latestSort = vi.fn()
  const onSubmit = vi.fn((event: Event) => event.preventDefault())
  const headerBuilt = vi.fn()
  const [direction, setDirection] = createSignal<'asc' | 'desc' | undefined>(undefined)
  const [handler, setHandler] = createSignal<{ fn: (dir: 'asc' | 'desc') => void }>({ fn: firstSort })

  const Label = () => {
    headerBuilt()
    return <span>Title</span>
  }

  const container = mount(() => (
    <form onSubmit={onSubmit}>
      <Table aria-label="Courses">
        <TableHeader>
          <TableRow>
            <TableColumn sortable sortDirection={direction()} onSort={handler().fn}>
              <Label />
            </TableColumn>
            <TableColumn>Department</TableColumn>
          </TableRow>
        </TableHeader>
      </Table>
    </form>
  ))

  const [titleHeader, deptHeader] = [...container.querySelectorAll<HTMLTableCellElement>('th')]
  expect(headerBuilt).toHaveBeenCalledOnce()
  expect(titleHeader!.getAttribute('aria-sort')).toBe('none')
  expect(deptHeader!.getAttribute('aria-sort')).toBeNull()
  expect(deptHeader!.querySelector('button')).toBeNull()

  const button = titleHeader!.querySelector<HTMLButtonElement>('button.table-sort-button')
  expect(button).not.toBeNull()
  expect(button!.type).toBe('button')
  expect(button!.textContent).toBe('Title')

  button!.click()
  expect(firstSort).toHaveBeenLastCalledWith('asc')
  expect(onSubmit).not.toHaveBeenCalled()

  setDirection('asc')
  setHandler({ fn: latestSort })
  flush()
  expect(titleHeader!.getAttribute('aria-sort')).toBe('ascending')
  button!.click()
  expect(firstSort).toHaveBeenCalledTimes(1)
  expect(latestSort).toHaveBeenLastCalledWith('desc')

  setDirection('desc')
  flush()
  expect(titleHeader!.getAttribute('aria-sort')).toBe('descending')
  button!.click()
  expect(latestSort).toHaveBeenLastCalledWith('asc')
})

it('leaves authored header controls alone when a sortable column has no onSort', () => {
  const container = mount(() => (
    <Table aria-label="Courses">
      <TableHeader>
        <TableRow>
          <TableColumn sortable><button type="button">Title</button></TableColumn>
        </TableRow>
      </TableHeader>
    </Table>
  ))
  expect(container.querySelectorAll('th button')).toHaveLength(1)
  expect(container.querySelector('th button.table-sort-button')).toBeNull()
  expect(container.querySelector('th')!.getAttribute('aria-sort')).toBe('none')
})

it('keeps the header content when the sort handler is added and removed', () => {
  const [sortable, setSortable] = createSignal(false)
  const container = mount(() => (
    <Table aria-label="Courses">
      <TableHeader>
        <TableRow>
          <TableColumn sortable onSort={sortable() ? () => {} : undefined}><span>Title</span></TableColumn>
        </TableRow>
      </TableHeader>
    </Table>
  ))
  const header = container.querySelector('th')!
  for (const on of [true, false, true]) {
    setSortable(on)
    flush()
    expect(header.querySelectorAll('button')).toHaveLength(on ? 1 : 0)
    expect(header.textContent).toBe('Title')
  }
})
