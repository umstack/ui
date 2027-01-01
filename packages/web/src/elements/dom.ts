/** Write an attribute only when it changes; null removes it. */
export function setAttr(el: Element, name: string, value: string | null) {
  if (value == null) {
    if (el.hasAttribute(name)) el.removeAttribute(name)
  } else if (el.getAttribute(name) !== value) {
    el.setAttribute(name, value)
  }
}

const patchKey = (el: Element) => [
  el.tagName, el.className, ...el.getAttributeNames().filter(name => name.startsWith('data-wh-') || name === 'data-day').map(name => `${name}=${el.getAttribute(name)}`),
].join(' ')

/**
 * Makes the children of `target` look like the children of `next`. Elements of the same kind stay in the page and
 * only get the new attributes and text, so an input keeps its focus and what is being typed in it. Input values and
 * checked states are left to the caller.
 */
export function patchChildren(target: Element, next: Element): void {
  const current = [...target.children]
  const wanted = [...next.children].map(child => {
    const index = current.findIndex(item => patchKey(item) === patchKey(child))
    if (index < 0) return child
    const kept = current.splice(index, 1)[0]!
    for (const name of kept.getAttributeNames()) if (!child.hasAttribute(name)) kept.removeAttribute(name)
    for (const name of child.getAttributeNames()) setAttr(kept, name, child.getAttribute(name))
    if (child.children.length || kept.children.length) patchChildren(kept, child)
    else if (kept.textContent !== child.textContent) kept.textContent = child.textContent
    return kept
  })
  for (const item of current) item.remove()
  wanted.forEach((item, index) => {
    if (target.children[index] !== item) target.insertBefore(item, target.children[index] ?? null)
  })
}

/** Write a data attribute only when it changes; null removes it. */
export function setData(el: HTMLElement, name: string, value: string | null) {
  if (value == null) {
    if (el.dataset[name] !== undefined) delete el.dataset[name]
  } else if (el.dataset[name] !== value) {
    el.dataset[name] = value
  }
}

export function element<Name extends keyof HTMLElementTagNameMap>(name: Name, className: string) {
  const node = document.createElement(name)
  node.className = className
  return node
}

/** Write text only when it changes. */
export function setText(node: HTMLElement, text: string) {
  if (node.textContent !== text) node.textContent = text
}

/** Puts nodes in order without moving the ones that are already in place. */
export function arrange(parent: HTMLElement, nodes: readonly HTMLElement[]) {
  let current = parent.firstElementChild
  let inPlace = 0
  while (current && current === nodes[inPlace]) {
    current = current.nextElementSibling
    inPlace++
  }
  if (!current && inPlace === nodes.length) return
  const keep = new Set<Element>(nodes)
  for (const child of [...parent.children]) if (!keep.has(child)) child.remove()
  placeChildren(parent, nodes)
}

/** Reads JSON from an attribute. Broken text counts as no value. */
export function parseJson(text: string | null): unknown {
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

const nodeKeys = new WeakMap<Element, string>()

/** Fills a list and keeps the element of every key, so that a pressed button does not lose its focus. */
export function keepKeyed<Item, Node extends HTMLElement>(
  parent: HTMLElement,
  items: readonly Item[],
  keyOf: (item: Item) => string,
  create: () => Node,
  update: (node: Node, item: Item) => void,
) {
  const existing = new Map([...parent.children].map(child => [nodeKeys.get(child), child as Node]))
  const keys = new Set<string | undefined>(items.map(keyOf))
  // Removed first: a kept node that has to move loses its focus.
  for (const [key, node] of existing) if (!keys.has(key)) node.remove()
  items.forEach((item, index) => {
    const key = keyOf(item)
    const node = existing.get(key) ?? create()
    nodeKeys.set(node, key)
    update(node, item)
    if (parent.children[index] !== node) parent.insertBefore(node, parent.children[index] ?? null)
  })
}

/** Moves the children of an element into the part that shows them, also those that a framework adds later. */
export class ChildAdopter {
  private readonly observer = new MutationObserver(() => this.adopt())

  constructor(private readonly host: HTMLElement, private readonly root: HTMLElement, private readonly target: () => HTMLElement) {}

  connect() {
    this.adopt()
    this.observer.observe(this.host, { childList: true })
  }

  disconnect() { this.observer.disconnect() }

  private adopt() {
    const nodes = [...this.host.childNodes].filter(node => node !== this.root)
    if (nodes.length) this.target().append(...nodes)
  }
}

/** Creates an element with its content. Unlike a string of HTML, this works under a strict Trusted Types policy. */
export function createElement<Name extends keyof HTMLElementTagNameMap>(
  name: Name,
  attributes: Readonly<Record<string, string>>,
  ...children: (Node | string)[]
): HTMLElementTagNameMap[Name] {
  const node = document.createElement(name)
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value)
  node.append(...children)
  return node
}

type Attributes = Readonly<Record<string, string | undefined>>

/** Writes only what differs from the attributes written last time. Without `previous`, compares with the element. */
export function patchAttributes(el: Element, next: Attributes, previous?: Attributes) {
  for (const name in next) {
    const value = next[name]
    if (!previous || previous[name] !== value) setAttr(el, name, value ?? null)
  }
}

/**
 * Makes `node` the child at `index`. Going on from the child before it avoids counting through a long list,
 * unless a renderer has taken that one away. A node that is already there is not moved, so it keeps focus.
 */
export function placeChild(parent: Element, node: Element, index: number, previous: Element | undefined) {
  const next = previous?.parentNode === parent ? previous.nextElementSibling : parent.children[index] ?? null
  if (node !== next) parent.insertBefore(node, next)
}

/** Puts nodes first in `parent`, in this order. */
export function placeChildren(parent: Element, nodes: readonly Element[]) {
  nodes.forEach((node, index) => placeChild(parent, node, index, nodes[index - 1]))
}
