/** Write an attribute only when it changes; null removes it. */
export function setAttr(el: Element, name: string, value: string | null) {
  if (value == null) {
    if (el.hasAttribute(name)) el.removeAttribute(name)
  } else if (el.getAttribute(name) !== value) {
    el.setAttribute(name, value)
  }
}

/** Write a data attribute only when it changes; null removes it. */
export function setData(el: HTMLElement, name: string, value: string | null) {
  if (value == null) {
    if (name in el.dataset) delete el.dataset[name]
  } else if (el.dataset[name] !== value) {
    el.dataset[name] = value
  }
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
