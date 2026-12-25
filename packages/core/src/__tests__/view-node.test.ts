import { afterEach, describe, expect, it } from 'vitest'
import { h, viewHtml, ViewRenderer } from '../view-node.js'

describe('view nodes', () => {
  afterEach(() => { document.body.replaceChildren() })

  it('escapes every text and attribute of the server HTML', () => {
    const nodes = [h('p', { title: '"><img src=x onerror=alert(1)>', hidden: true, lang: undefined }, '<script>', ' & "x"')]
    const html = viewHtml(nodes)
    expect(html).toBe('<p title="&quot;&gt;&lt;img src=x onerror=alert(1)&gt;" hidden="">&lt;script&gt; &amp; &quot;x&quot;</p>')
    document.body.innerHTML = html
    expect(document.body.children).toHaveLength(1)
    expect(document.body.textContent).toBe('<script> & "x"')
  })

  it('shows data that looks like a node as text', () => {
    // The owner's data is often JSON, whose fields can be anything.
    const title = JSON.parse('{"tag":"img","attrs":{"src":"x","onerror":"alert(1)"},"children":[]}') as string
    const nodes = () => [h('p', {}, title, [title])]
    expect(viewHtml(nodes())).not.toContain('<img')
    new ViewRenderer().render(document.body, nodes())
    expect(document.querySelector('img')).toBeNull()
  })

  it('takes over server HTML, corrects what differs, and drops what is left over', () => {
    const view = (time: string) => [
      h('select', { key: 'room', value: 'b' }, h('option', { value: 'a' }, 'A'), h('option', { value: 'b' }, 'B')),
      h('ul', { key: 'list' }, h('li', { key: 1, class: 'one' }, time), h('li', { key: 2 }, 'Two')),
    ]
    document.body.innerHTML = `<!--[-->${viewHtml(view('09:00'))}<!--]--><p>Old</p>`
    const elements = [...document.querySelectorAll('select, ul, li')]
    document.querySelector('li')!.setAttribute('data-old', 'true')
    new ViewRenderer().render(document.body, view('12:00'))
    expect([...document.querySelectorAll('select, ul, li')]).toEqual(elements)
    expect(document.querySelector('select')!.value).toBe('b')
    expect(document.querySelector('li')!.outerHTML).toBe('<li class="one">12:00</li>')
    expect(document.querySelector('p')).toBeNull()
  })

  it('keeps the element, focus and scroll of a key when its neighbours come and go', () => {
    const renderer = new ViewRenderer()
    const draw = (...keys: string[]) => renderer.render(document.body, keys.map(key => h('button', { key }, key)))
    draw('a', 'b', 'c')
    const button = [...document.querySelectorAll('button')].find(node => node.textContent === 'c')!
    button.focus()
    draw('c')
    draw('x', 'c', 'y')
    expect(document.querySelectorAll('button')[1]).toBe(button)
    expect(document.activeElement).toBe(button)
    // Another key never gets a used element, because it would inherit its focus.
    draw('z')
    expect(document.querySelector('button')).not.toBe(button)
    expect(document.activeElement).toBe(document.body)
  })

  it('draws SVG in its own namespace', () => {
    new ViewRenderer().render(document.body, [h('svg', { viewBox: '0 0 1 1' }, h('path', { d: 'M 0 0' }))])
    expect(document.querySelector('path')!.namespaceURI).toBe('http://www.w3.org/2000/svg')
  })
})
