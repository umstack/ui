/** Attribute readers and content handling shared by the elements that wrap content of the page. */

export function numberAttribute(element: Element, name: string): number | undefined {
  const raw = element.getAttribute(name)
  if (raw === null || raw.trim() === '') return undefined
  const value = Number(raw)
  return Number.isFinite(value) ? value : undefined
}

export const flagAttribute = (element: Element, name: string): boolean => element.hasAttribute(name) && element.getAttribute(name) !== 'false'

export function listAttribute<T>(value: string | null): T[] {
  if (!value) return []
  try {
    const parsed: unknown = JSON.parse(value)
    return Array.isArray(parsed) ? parsed as T[] : []
  } catch {
    return []
  }
}

/** Properties that code set before the browser knew the element hide the accessors of the class. */
export function upgradeProperties(element: HTMLElement, names: readonly string[]): void {
  for (const name of names) {
    const own = Object.getOwnPropertyDescriptor(element, name)
    if (!own) continue
    Reflect.deleteProperty(element, name)
    Reflect.set(element, name, own.value)
  }
}

/** Moves children of the element, now and later, to their place inside `root`. Returns the cleanup. */
export function adoptChildren(element: HTMLElement, root: HTMLElement, place: (node: ChildNode) => void): () => void {
  const adopt = () => {
    for (const node of [...element.childNodes]) if (node !== root) place(node)
  }
  adopt()
  const observer = new MutationObserver(adopt)
  observer.observe(element, { childList: true })
  return () => observer.disconnect()
}

export const slotOf = (node: Node): string | null => node instanceof Element ? node.getAttribute('slot') : null

export function createPart<Tag extends keyof HTMLElementTagNameMap>(tag: Tag, className: string): HTMLElementTagNameMap[Tag] {
  const element = document.createElement(tag)
  element.className = className
  return element
}
