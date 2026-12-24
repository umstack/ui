import { flushSync, mount, unmount } from 'svelte'
import { afterEach, expect, it, vi } from 'vitest'
import TableHarness from './TableHarness.svelte'

let cleanup = async () => {}
afterEach(async () => { await cleanup(); document.body.replaceChildren() })

function render(props: Record<string, unknown> = {}) {
  const container = document.createElement('div')
  document.body.append(container)
  const app = mount(TableHarness, { target: container, props: props as any })
  flushSync()
  cleanup = () => unmount(app)
  return { container, app }
}

it('renders sortable TableColumn headers as native buttons with aria-sort and invokes onSort', () => {
  const onSort = vi.fn()
  const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault())
  const { container, app } = render({ mode: 'sortable', onSort, onSubmit })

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

  app.setDirection('asc')
  flushSync()
  expect(titleHeader!.getAttribute('aria-sort')).toBe('ascending')
  button!.click()
  expect(onSort).toHaveBeenLastCalledWith('desc')

  app.setDirection('desc')
  flushSync()
  expect(titleHeader!.getAttribute('aria-sort')).toBe('descending')
  button!.click()
  expect(onSort).toHaveBeenLastCalledWith('asc')
})

it('leaves authored header controls alone when a sortable column has no onSort', () => {
  const { container } = render({ mode: 'authored-button' })
  expect(container.querySelectorAll('th button')).toHaveLength(1)
  expect(container.querySelector('th')!.getAttribute('aria-sort')).toBe('none')
})
