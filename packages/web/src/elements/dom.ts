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

/** Puts a node right after `previous`, or first. A node that is already there is not moved, so it keeps focus. */
export function placeAfter(parent: Element, previous: Element | undefined, node: Element) {
  const next = previous ? previous.nextElementSibling : parent.firstElementChild
  if (node !== next) parent.insertBefore(node, next)
}

/** Puts nodes first in `parent`, in this order. */
export function placeChildren(parent: Element, nodes: readonly Element[]) {
  let previous: Element | undefined
  for (const node of nodes) {
    placeAfter(parent, previous, node)
    previous = node
  }
}
