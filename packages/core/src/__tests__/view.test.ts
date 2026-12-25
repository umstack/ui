import { afterEach, expect, it } from 'vitest'
import { h, lastResult, renderView } from '../view.js'
import type { ViewNode } from '../view.js'

afterEach(() => document.body.replaceChildren())

const MATHML = 'http://www.w3.org/1998/Math/MathML'

function host(html = ''): HTMLElement {
  const element = document.createElement('div')
  element.innerHTML = html
  document.body.append(element)
  return element
}
const show = (root: Element, ...children: ViewNode[]) => renderView(root, { attributes: {}, children })
const row = (key: string, text = key) => ({ ...h('li', { 'data-row': key }, text), key })

it('takes over matching server markup, removes comments, and corrects what differs', () => {
  const root = host('<!--[--><p class="a" title="old">Server</p><!--]--><span>gone</span>')
  const [paragraph] = root.children
  const text = paragraph!.firstChild
  show(root, h('p', { class: 'a' }, 'Browser'))
  expect(root.innerHTML).toBe('<p class="a">Browser</p>')
  expect(root.firstChild).toBe(paragraph)
  expect(paragraph!.firstChild).toBe(text)
})

it('keeps attributes of the root that the application wrote and removes only its own', () => {
  const root = host()
  root.id = 'mine'
  renderView(root, { attributes: { 'data-state': 'a' }, children: [] })
  renderView(root, { attributes: {}, children: [] })
  expect(root.outerHTML).toBe('<div id="mine"></div>')
})

it('keeps rows with a key when rows before them go, and does not move the others', async () => {
  const root = host()
  show(root, row('a'), row('b'), row('c'))
  const [, b, c] = root.children
  const changes: MutationRecord[] = []
  const observer = new MutationObserver(records => changes.push(...records))
  observer.observe(root, { childList: true })
  show(root, row('b'), row('c'), row('d'))
  changes.push(...observer.takeRecords())
  observer.disconnect()
  expect([...root.children].slice(0, 2)).toEqual([b, c])
  expect(root.textContent).toBe('bcd')
  expect(changes).toHaveLength(2)

  // Another order, a new row between, and one that became another kind of element.
  show(root, row('d'), row('x'), { ...h('p', {}, 'b'), key: 'b' }, row('c'))
  expect([...root.children].map(child => `${child.localName}:${child.textContent}`)).toEqual(['li:d', 'li:x', 'p:b', 'li:c'])
  expect(root.children[3]).toBe(c)
})

it('replaces a formula that a framework made with unknown HTML elements', () => {
  const root = host()
  const wrong = document.createElement('math')
  wrong.append(document.createElement('mi'))
  root.append(wrong)
  show(root, h('math', {}, h('mi', {}, 'x')), h('p', {}, 'after'))
  expect(root.querySelector('mi')!.namespaceURI).toBe(MATHML)
  expect(root.querySelector('p')!.namespaceURI).toBe('http://www.w3.org/1999/xhtml')
  expect(root.children).toHaveLength(2)
})

it('gives the text that an HTML parser would give', () => {
  expect(h('p', { title: 'a\r\nb', hidden: true, id: undefined }, 'a\r\n', ['b\0', false, '']))
    .toEqual({ tag: 'p', attributes: { title: 'a\nb', hidden: true }, children: ['a\nb\ufffd'] })
})

it('remembers a result until the content of an argument changes', () => {
  let runs = 0
  const compute = lastResult((_list: readonly number[], _options: { a?: number }, _data: unknown) => ++runs)
  const data = new Map()
  expect(compute([1, 2], { a: 1 }, data)).toBe(1)
  expect(compute([1, 2], { a: 1 }, data)).toBe(1)
  expect(compute([1, 3], { a: 1 }, data)).toBe(2)
  expect(compute([1, 3], {}, data)).toBe(3)
  // Objects that are no plain data are compared by identity.
  expect(compute([1, 3], {}, new Map())).toBe(4)
})
