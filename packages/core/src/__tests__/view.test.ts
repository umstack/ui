import { afterEach, expect, it } from 'vitest'
import { h, lastResult, renderView, setViewAttribute, viewChildren } from '../view.js'
import type { ViewContent } from '../view.js'

afterEach(() => document.body.replaceChildren())

const MATHML = 'http://www.w3.org/1998/Math/MathML'

function host(html = ''): HTMLElement {
  const element = document.createElement('div')
  element.innerHTML = html
  document.body.append(element)
  return element
}
const show = (root: Element, ...content: ViewContent[]) => renderView(root, { attributes: {}, children: viewChildren(content) })
const row = (key: string, text = key) => h('li', { key, 'data-row': key }, text)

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
  show(root, row('d'), row('x'), h('p', { key: 'b' }, 'b'), row('c'))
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

it('draws SVG in its own namespace, also what comes into it later', () => {
  const root = host()
  const paths = (...keys: string[]) => h('svg', { viewBox: '0 0 1 1' }, keys.map(key => h('path', { key, d: 'M 0 0' })))
  show(root, paths('a'))
  const [first] = root.querySelectorAll('path')
  show(root, paths('b', 'a'), h('p', {}, 'after'))
  expect([...root.querySelectorAll('svg, path')].map(element => element.namespaceURI)).toEqual(Array(3).fill('http://www.w3.org/2000/svg'))
  expect(root.querySelectorAll('path')[1]).toBe(first)
  expect(root.querySelector('p')!.namespaceURI).toBe('http://www.w3.org/1999/xhtml')
})

it('writes text, attributes, styles and field values that look like markup as they are', () => {
  const attack = '"><script>alert(1)</script>&'
  const root = host()
  show(root, h('div', { title: attack, style: { color: `red;background:url(${attack})`, '--note': attack } },
    attack, h('textarea', { value: `</textarea>${attack}` }), h('input', { value: attack })))
  const box = root.firstElementChild as HTMLElement
  expect(root.querySelector('script')).toBeNull()
  expect(box.title).toBe(attack)
  expect(box.firstChild!.nodeValue).toBe(attack)
  // A value cannot add another declaration.
  expect(box.style.background).toBe('')
  expect(root.querySelector('textarea')!.value).toBe(`</textarea>${attack}`)
  expect(root.querySelector('input')!.value).toBe(attack)
})

it('reads an object from the data as text, never as an element', () => {
  // The data of an application is often JSON, whose fields can be anything.
  const forged = JSON.parse('{"tag":"img","attributes":{"src":"x","onerror":"alert(1)"},"children":[]}') as string
  const root = host()
  show(root, h('p', { title: forged }, 'By ', forged, [forged]))
  expect(root.innerHTML).toBe('<p title="[object Object]">By [object Object][object Object]</p>')
})

it('leaves out attributes without a value, except in ARIA states', () => {
  const root = host()
  show(root, h('div', { 'data-on': true, 'data-off': false, 'aria-expanded': false, 'aria-label': undefined, hidden: true, lang: null }))
  expect(root.innerHTML).toBe('<div data-on="true" aria-expanded="false" hidden=""></div>')
})

it('describes the value of a field for the page of a server, and writes the live value only when it differs', () => {
  const root = host()
  const view = (value: string, text: string) => [
    h('select', { value }, ['a', 'b'].map(key => h('option', { key, value: key }, key))),
    h('input', { value: text }),
    h('textarea', { value: text }),
  ]
  show(root, view('b', 'one'))
  expect(root.innerHTML).toBe('<select><option value="a">a</option><option value="b" selected="">b</option></select><input value="one"><textarea>one</textarea>')
  const [select, input, area] = [root.querySelector('select')!, root.querySelector('input')!, root.querySelector('textarea')!]
  area.value = input.value = 'typed'
  input.focus()
  input.setSelectionRange(2, 2)
  show(root, view('a', 'typed'))
  expect(input.selectionStart).toBe(2)
  expect([select.value, input.value, area.value]).toEqual(['a', 'typed', 'typed'])
  show(root, view('b', ''))
  expect([select.value, input.value, area.value]).toEqual(['b', '', ''])
})

it('moves elements around the focused one, which never leaves the document', () => {
  const root = host()
  const list = (keys: string[]) => h('ul', {}, keys.map(key => h('li', { key }, h('input', { 'aria-label': key }))))
  const field = (name: string) => root.querySelector<HTMLInputElement>(`[aria-label="${name}"]`)!
  show(root, list(['a', 'b', 'c', 'd']))
  const [c, d] = [field('c'), field('d')]
  c.value = 'typed'
  c.focus()
  let blurs = 0
  c.addEventListener('blur', () => { blurs++ })

  for (const order of [['c', 'a', 'b', 'd'], ['d', 'b', 'c'], ['x', 'c', 'd', 'a']]) {
    show(root, list(order))
    expect([...root.querySelectorAll('input')].map(input => input.getAttribute('aria-label'))).toEqual(order)
    expect(field('c')).toBe(c)
    expect(document.activeElement).toBe(c)
  }
  expect(c.value).toBe('typed')
  expect(field('d')).toBe(d)
  expect(blurs).toBe(0)
  // Another key never gets a used element, because it would inherit its focus.
  show(root, list(['z']))
  expect(field('z')).not.toBe(c)
  expect(document.activeElement).toBe(document.body)
})

it('writes nothing when the content is the same', () => {
  const root = host()
  const content = () => h('p', { class: 'text', style: { color: 'red' } }, 'One ', h('b', {}, 'two'), h('input', { value: 'x' }))
  show(root, content())
  const observer = new MutationObserver(() => {})
  observer.observe(root, { subtree: true, childList: true, attributes: true, characterData: true })
  show(root, content())
  expect(observer.takeRecords()).toEqual([])
  observer.disconnect()
})

it('removes only the attributes and styles that it wrote itself', () => {
  const root = host()
  show(root, h('textarea', { title: 'Reply', style: { width: '10px', color: 'red' } }))
  const area = root.querySelector('textarea')!
  // A browser writes the size here when a person drags the corner of the field.
  area.style.height = '120px'
  show(root, h('textarea', { style: { color: 'blue' } }))
  expect(area.hasAttribute('title')).toBe(false)
  expect([area.style.width, area.style.color, area.style.height]).toEqual(['', 'blue', '120px'])
})

it('writes the styles of a server page again when a security policy ignored them', () => {
  const root = host('<p style="color:red">a</p><p style="color:red">b</p>')
  const [blocked, applied] = root.querySelectorAll('p')
  // The attribute is there, but it has no effect.
  Object.defineProperty(blocked, 'style', { value: document.createElement('p').style })
  show(root, h('p', { style: { color: 'red' } }, 'a'), h('p', { style: { color: 'green' } }, 'b'))
  expect(blocked!.style.color).toBe('red')
  expect(applied!.style.color).toBe('green')
})

it('knows about an attribute that changed at once', () => {
  const root = host()
  const button = (tabindex: number) => h('button', { tabindex })
  show(root, button(-1))
  setViewAttribute(root.firstElementChild!, 'tabindex', '0')
  show(root, button(-1))
  expect(root.innerHTML).toBe('<button tabindex="-1"></button>')
})

it('gives the text that an HTML parser would give', () => {
  const { tag, attributes, children } = h('p', { title: 'a\r\nb', hidden: true, id: undefined }, 'a\r\n', ['b\0', false, ''])
  expect({ tag, attributes, children }).toEqual({ tag: 'p', attributes: { title: 'a\nb', hidden: true }, children: ['a\nb\ufffd'] })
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
