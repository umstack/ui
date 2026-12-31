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
    if (name in el.dataset) delete el.dataset[name]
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
  const keep = new Set<Element>(nodes)
  for (const child of [...parent.children]) if (!keep.has(child)) child.remove()
  nodes.forEach((node, index) => {
    if (parent.children[index] !== node) parent.insertBefore(node, parent.children[index] ?? null)
  })
}
