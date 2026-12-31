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
    if (el.dataset[name] !== undefined) delete el.dataset[name]
  } else if (el.dataset[name] !== value) {
    el.dataset[name] = value
  }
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
