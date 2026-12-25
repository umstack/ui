import { afterEach, expect, it, onTestFinished, vi } from 'vitest'
import { buildJsonTree, JsonViewerController, resolveJsonInput, safeJsonStringify } from '../json-viewer.js'
import type { JsonViewerOptions } from '../json-viewer.js'

afterEach(() => {
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

const byPath = (host: HTMLElement, path: string) => host.querySelector<HTMLElement>(`[data-json-path="${path}"]`)
const press = (key: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
  document.activeElement!.dispatchEvent(event)
  return event
}
const focusedPath = () => (document.activeElement as HTMLElement).dataset.jsonPath
const shownKeys = (host: HTMLElement) => [...host.querySelectorAll('.json-viewer-node')].map(node => node.querySelector('.json-viewer-key')?.textContent)

function setup(initial: JsonViewerOptions) {
  const host = document.createElement('section')
  document.body.append(host)
  let options = initial
  const controller = new JsonViewerController(host, () => options)
  controller.connect()
  onTestFinished(() => controller.disconnect())
  const input = host.querySelector<HTMLInputElement>('.json-viewer-search-input')!
  return {
    host,
    update(next: Partial<JsonViewerOptions>) { options = { ...options, ...next }; controller.sync() },
    search(query: string) {
      input.value = query
      input.dispatchEvent(new Event('input', { bubbles: true }))
    },
    action: (name: string) => host.querySelector<HTMLButtonElement>(`[data-action="${name}"]`)!.click(),
  }
}

it('handles circular references, BigInt, Date, sorted keys, and maxNodes truncation', () => {
  const obj: Record<string, unknown> = { z: 1n, a: new Date('2026-12-25T00:00:00.000Z') }
  obj.self = obj
  const { root } = buildJsonTree(obj, { sortKeys: true })
  expect(root.children.map(c => c.key)).toEqual(['a', 'self', 'z'])
  expect(root.children[1]!.kind).toBe('circular')
  expect(root.children[2]!.preview).toBe('1n')
  expect(safeJsonStringify(obj)).toContain('[Circular]')

  const large = Array.from({ length: 200 }, (_, i) => i)
  const bounded = buildJsonTree(large, { maxNodes: 25 })
  expect(bounded.truncated).toBe(true)
  expect(bounded.root.children.length).toBeLessThan(200)
})

it('reverses ArrowLeft and ArrowRight in RTL and supports Home, End, and * keys', () => {
  const host = document.createElement('section')
  host.dir = 'rtl'
  document.body.append(host)
  const ctrl = new JsonViewerController(host, () => ({
    value: { a: { x: 1 }, b: { y: 2 } },
    defaultExpandDepth: 1,
  }))
  ctrl.connect()

  const nodeA = host.querySelector<HTMLElement>('[data-json-path="$.a"]')!
  expect(nodeA.getAttribute('aria-expanded')).toBe('false')
  nodeA.focus()
  // In RTL, ArrowLeft is forward (expand)
  nodeA.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))
  expect(host.querySelector('[data-json-path="$.a"]')!.getAttribute('aria-expanded')).toBe('true')
  // In RTL, ArrowRight collapses
  host.querySelector<HTMLElement>('[data-json-path="$.a"]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
  expect(host.querySelector('[data-json-path="$.a"]')!.getAttribute('aria-expanded')).toBe('false')

  // * expands all siblings at the same level
  host.querySelector<HTMLElement>('[data-json-path="$.a"]')!.dispatchEvent(new KeyboardEvent('keydown', { key: '*', bubbles: true }))
  expect(host.querySelector('[data-json-path="$.a.x"]')).not.toBeNull()
  expect(host.querySelector('[data-json-path="$.b.y"]')).not.toBeNull()

  // Home and End navigate to first and last visible items
  host.querySelector<HTMLElement>('[data-json-path="$.a"]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }))
  expect((document.activeElement as HTMLElement)?.dataset.jsonPath).toBe('$.b.y')
  ;(document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }))
  expect((document.activeElement as HTMLElement)?.dataset.jsonPath).toBe('$')

  ctrl.disconnect()
})

it('shows a JSON text exactly as written: long numbers, order of keys, and special keys', () => {
  const source = '{"b": 12345678901234567890, "10": 1.50, "2": -0, "__proto__": {"x": 1}, "": null, "a\\"\\u0031": 1e400, "same": 1, "same": 2}'
  const { host } = setup({ source })
  expect(shownKeys(host)).toEqual([undefined, 'b', '10', '2', '__proto__', 'x', '""', 'a"1', 'same'])
  expect(byPath(host, '$.b')!.textContent).toBe('b: 12345678901234567890')
  expect(host.querySelector('[data-json-path=\'$["10"]\']')!.textContent).toBe('10: 1.50')
  expect(host.querySelector('[data-json-path=\'$["2"]\']')!.textContent).toBe('2: -0')
  expect(byPath(host, '$.same')!.textContent).toBe('same: 2')
  // As in `JSON.parse`, so a program and a person read the same data.
  expect((JSON.parse(source) as { same: number }).same).toBe(2)
})

it('tells an empty text, null, and a mistake apart', () => {
  const { host, update } = setup({ source: 'null' })
  expect(host.querySelector('[role="tree"]')!.textContent).toBe('null')
  update({ source: '  ' })
  expect(host.querySelector('[role="tree"]')).toBeNull()
  expect(host.querySelector('.json-viewer-empty')!.textContent).toBe('No data.')
  update({ source: '[1,]' })
  expect(host.querySelector('[role="alert"]')!.textContent).toMatch(/^Invalid JSON: ./)
  expect(host.querySelector<HTMLElement>('.json-viewer-copy')!.hidden).toBe(true)
  update({ source: '[1]' })
  expect(host.querySelector('[role="alert"]')).toBeNull()
  expect(byPath(host, '$[0]')).not.toBeNull()
})

it('copies a JSON text unchanged and a value as JSON', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
  const source = '{"id":12345678901234567890}'
  const { host, update } = setup({ source })
  const copy = host.querySelector<HTMLButtonElement>('.json-viewer-copy')!
  copy.click()
  await Promise.resolve()
  expect(writeText).toHaveBeenLastCalledWith(source)
  const shared = { n: 1 }
  update({ source: undefined, value: { a: shared, b: shared } })
  copy.click()
  await Promise.resolve()
  // The same object twice is no cycle.
  expect(JSON.parse(writeText.mock.lastCall![0] as string)).toEqual({ a: { n: 1 }, b: { n: 1 } })
})

it('shows the outer levels first when there is too much data, and says so', () => {
  const value = { huge: Array.from({ length: 30_000 }, (_, index) => index), after: { ok: true } }
  const { host, update } = setup({ value })
  expect(byPath(host, '$.after.ok')).toBeNull()
  expect(byPath(host, '$.after')).not.toBeNull()
  expect(host.querySelector('.json-viewer-truncated')!.textContent).toContain('10000')
  expect(byPath(host, '$.huge')!.textContent).toContain('30000 items')
  update({ value: { small: 1 } })
  expect(host.querySelector('.json-viewer-truncated')).toBeNull()
})

it('reads nesting that is deep enough to break recursive code', () => {
  const { host } = setup({ source: '['.repeat(5_000) + ']'.repeat(5_000) })
  expect(host.querySelector('.json-viewer-truncated')).not.toBeNull()
  let value: unknown = 1
  for (let depth = 0; depth < 20_000; depth++) value = [value]
  expect(buildJsonTree(value).truncated).toBe(true)
  expect(safeJsonStringify(value)).toBe('')
  expect(resolveJsonInput({ value })).toEqual({ ok: true, value })
})

it('follows the tree keyboard pattern: arrows, one tab stop, letters, and no keys of the browser', () => {
  const { host } = setup({ value: { name: 1, note: { text: 2 }, їжа: 3, last: 4 }, defaultExpandDepth: 1 })
  const tabStops = () => [...host.querySelectorAll('[role="treeitem"][tabindex="0"]')].map(node => (node as HTMLElement).dataset.jsonPath)
  expect(tabStops()).toEqual(['$'])
  byPath(host, '$')!.focus()
  press('ArrowDown')
  press('ArrowDown')
  expect(focusedPath()).toBe('$.note')
  expect(tabStops()).toEqual(['$.note'])
  press('Enter')
  expect(byPath(host, '$.note.text')).not.toBeNull()
  press('ArrowRight')
  expect(focusedPath()).toBe('$.note.text')
  press('ArrowLeft')
  expect(focusedPath()).toBe('$.note')
  press('ArrowUp')
  expect(focusedPath()).toBe('$.name')

  press('n')
  expect(focusedPath()).toBe('$.note')
  // Alt and an arrow is "back" in the browser, and Ctrl and a letter is a shortcut.
  for (const init of [{ altKey: true }, { ctrlKey: true }, { metaKey: true }]) {
    expect(press('ArrowLeft', init).defaultPrevented).toBe(false)
    expect(press('l', init).defaultPrevented).toBe(false)
  }
  expect(focusedPath()).toBe('$.note')
  expect(press('Tab').defaultPrevented).toBe(false)
})

it('moves the focus to the entry that closed when the focused one is inside it', () => {
  const { host, action } = setup({ value: { a: { b: { c: 1 } } }, defaultExpandDepth: 5 })
  byPath(host, '$.a.b.c')!.focus()
  action('collapse-all')
  expect(focusedPath()).toBe('$')
  expect(host.querySelectorAll('[role="treeitem"]')).toHaveLength(1)
})

it('opens what a search finds, lets the reader close it, and goes back afterwards', () => {
  const onExpandedPathsChange = vi.fn()
  const { host, search } = setup({
    value: { courses: [{ name: 'Фізика' }, { name: 'Хімія' }], other: { x: 1 } }, defaultExpandDepth: 1, onExpandedPathsChange,
  })
  search('фізика')
  expect(shownKeys(host)).toEqual([undefined, 'courses', '0', 'name'])
  expect(host.querySelector('.json-viewer-status')!.textContent).toBe('1 match')
  byPath(host, '$.courses')!.click()
  expect(shownKeys(host)).toEqual([undefined, 'courses'])
  // The search opened it, so the owner of the open entries does not hear about it.
  expect(onExpandedPathsChange).not.toHaveBeenCalled()
  search('немає')
  expect(host.querySelector('.json-viewer-empty')!.textContent).toBe('No matching entries.')
  expect(host.querySelector('[role="tree"]')).toBeNull()
  search('')
  expect(shownKeys(host)).toEqual([undefined, 'courses', 'other'])
})

it('opens data that comes later by default, and keeps what the reader closed', () => {
  const { host, update } = setup({ value: undefined })
  update({ value: { a: { b: 1 } } })
  expect(byPath(host, '$.a.b')).not.toBeNull()
  byPath(host, '$.a')!.click()
  update({ value: { a: { b: 2 }, c: 3 } })
  expect(byPath(host, '$.a.b')).toBeNull()
  expect(byPath(host, '$.c')).not.toBeNull()
})

it('keeps the elements of entries that did not change', () => {
  const { host, search, update } = setup({ value: { a: 1, b: 2 } })
  const b = byPath(host, '$.b')
  search('b')
  update({ label: 'Other' })
  search('')
  expect(byPath(host, '$.b')).toBe(b)
})
