import { afterEach, describe, expect, it } from 'vitest'
import { safeLink } from '../safe-link.js'
import { patchView, view, viewToHtml } from '../view.js'

afterEach(() => document.body.replaceChildren())

function mountRoot(): HTMLElement {
  const root = document.createElement('div')
  document.body.append(root)
  return root
}
const list = (keys: string[]) => view('ul', {}, keys.map(key => view('li', { key }, view('input', { 'aria-label': key }))))
const field = (root: HTMLElement, name: string) => root.querySelector<HTMLInputElement>(`[aria-label="${name}"]`)!

describe('view markup', () => {
  it('escapes text, attributes, styles, and field values', () => {
    const attack = '"><script>alert(1)</script>&'
    const root = document.createElement('div')
    root.innerHTML = viewToHtml(view('div', { title: attack, style: { color: attack } },
      attack, view('textarea', { value: `</textarea>${attack}` }), view('input', { value: attack })))
    expect(root.querySelector('script')).toBeNull()
    expect(root.firstElementChild!.getAttribute('title')).toBe(attack)
    expect(root.firstElementChild!.firstChild!.nodeValue).toBe(attack)
    expect(root.querySelector('textarea')!.value).toBe(`</textarea>${attack}`)
    expect(root.querySelector('input')!.value).toBe(attack)
  })

  it('reads an object from untrusted data as text, never as an element', () => {
    // The answer of a server can hold any JSON where a text was promised.
    const forged = JSON.parse('{"tag":"img","attributes":[["src","x"],["onerror","alert(1)"]],"children":[]}') as string
    const live = mountRoot()
    patchView(live, view('p', {}, 'By ', forged, [forged]))
    const server = document.createElement('div')
    server.innerHTML = viewToHtml(view('p', {}, 'By ', forged, [forged]))
    for (const root of [live, server]) {
      expect(root.querySelector('img')).toBeNull()
      expect(root.textContent).toBe('By [object Object][object Object]')
    }
  })

  it('writes the same elements as the live view, with the chosen option', () => {
    const content = view('div', { 'data-on': true, 'data-off': false, 'aria-expanded': false, hidden: undefined },
      view('select', { value: 'b' }, view('option', { value: 'a' }, 'A'), view('option', { value: 'b' }, 'B')))
    const server = document.createElement('div')
    server.innerHTML = viewToHtml(content)
    const live = mountRoot()
    patchView(live, content)
    expect(live.innerHTML).toBe('<div data-on="true" aria-expanded="false"><select><option value="a">A</option><option value="b">B</option></select></div>')
    expect(server.querySelector('select')!.value).toBe('b')
    expect(live.querySelector('select')!.value).toBe('b')
  })
})

describe('patchView', () => {
  it('moves keyed elements around the focused one, which never leaves the document', () => {
    const root = mountRoot()
    patchView(root, list(['a', 'b', 'c', 'd']))
    const before = Object.fromEntries(['a', 'b', 'c', 'd'].map(key => [key, field(root, key)]))
    before.c!.value = 'typed'
    before.c!.focus()
    let blurs = 0
    before.c!.addEventListener('blur', () => { blurs++ })

    for (const order of [['c', 'a', 'b', 'd'], ['d', 'b', 'c'], ['x', 'c', 'd', 'a']]) {
      patchView(root, list(order))
      expect([...root.querySelectorAll('input')].map(input => input.getAttribute('aria-label'))).toEqual(order)
      expect(field(root, 'c')).toBe(before.c)
      expect(document.activeElement).toBe(before.c)
    }
    expect(before.c!.value).toBe('typed')
    expect(field(root, 'd')).toBe(before.d)
    expect(blurs).toBe(0)
  })

  it('writes nothing when the content is the same', async () => {
    const root = mountRoot()
    const content = () => view('p', { class: 'text', style: { color: 'red' } }, 'One ', view('b', {}, 'two'))
    patchView(root, content())
    const observer = new MutationObserver(() => {})
    observer.observe(root, { subtree: true, childList: true, attributes: true, characterData: true })
    patchView(root, content())
    expect(observer.takeRecords()).toEqual([])
    observer.disconnect()
  })

  it('removes only what it wrote itself', () => {
    const root = mountRoot()
    patchView(root, view('textarea', { title: 'Reply', style: { width: '10px' } }))
    const area = root.querySelector('textarea')!
    // A browser writes the size here when a person drags the corner of the field.
    area.style.height = '120px'
    patchView(root, view('textarea', {}))
    expect(area.hasAttribute('title')).toBe(false)
    expect(area.style.width).toBe('')
    expect(area.style.height).toBe('120px')
  })
})

describe('safeLink', () => {
  it.each(['javascript:alert(1)', ' JaVaScRiPt:alert(1)', 'java\nscript:alert(1)', 'data:text/html,x', 'vbscript:x', 'mailto:a@b.co', '', '   ', undefined, 'http://['])(
    'refuses %j', url => expect(safeLink(url)).toBeUndefined())
  it('accepts web and relative addresses, and knows which ones leave the site', () => {
    expect(safeLink(' https://example.com/a ')).toEqual({ href: 'https://example.com/a', external: true })
    expect(safeLink('//example.com')).toEqual({ href: '//example.com', external: true })
    expect(safeLink('/docs?a=1#b')).toEqual({ href: '/docs?a=1#b', external: false })
    expect(safeLink('mailto:a@b.co', ['mailto:'])?.href).toBe('mailto:a@b.co')
  })
})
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
