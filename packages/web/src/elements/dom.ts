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

/** Puts nodes first in `parent`, in this order. Nodes that are already in place are not moved, so they keep focus. */
export function placeChildren(parent: Element, nodes: readonly Element[]) {
  let current = parent.firstElementChild
  for (const node of nodes) {
    if (node === current) current = current.nextElementSibling
    else parent.insertBefore(node, current)
  }
}
