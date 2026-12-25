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
