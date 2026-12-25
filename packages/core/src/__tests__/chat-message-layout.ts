export interface ChatLayout {
  /** Height of the visible area. Change it to model a hidden tab or an on-screen keyboard. */
  height: number
  /** Report size changes, as the browser does after layout. */
  resize: () => void
  restore: () => void
}

const isViewport = (element: Element) => element.classList.contains('chat-message-list-viewport')

/**
 * jsdom has no layout. Each message is 100px tall plus 1px per character, and the button above
 * the messages is 40px while it is shown. Scroll offsets are clamped, as in a browser.
 */
export function stubChatLayout(): ChatLayout {
  const layout: ChatLayout = { height: 300, resize: () => {}, restore: () => {} }
  const offsets = new WeakMap<Element, number>()
  const messageHeight = (message: Element) => 100 + (message.querySelector('.chat-message-body')?.textContent?.trim().length ?? 0)
  const content = (viewport: Element) => [...viewport.querySelectorAll('.chat-message')]
  const buttonHeight = (viewport: Element) => viewport.querySelector<HTMLElement>('.chat-message-list-older')!.hidden ? 0 : 40
  const total = (viewport: Element) => content(viewport).reduce((sum, message) => sum + messageHeight(message), buttonHeight(viewport))
  const scrollTop = (viewport: Element) => Math.min(offsets.get(viewport) ?? 0, Math.max(0, total(viewport) - layout.height))

  const rect = (element: Element) => {
    const viewport = element.closest('.chat-message-list-viewport')
    if (!viewport || element === viewport) return new DOMRect(0, 0, 400, layout.height)
    if (!element.classList.contains('chat-message')) return new DOMRect(0, 0, 400, total(viewport))
    let top = buttonHeight(viewport) - scrollTop(viewport)
    for (const message of content(viewport)) {
      if (message === element) break
      top += messageHeight(message)
    }
    return new DOMRect(0, top, 400, messageHeight(element))
  }

  const define = (owner: object, name: string, descriptor: PropertyDescriptor) => {
    const original = Object.getOwnPropertyDescriptor(owner, name)
    Object.defineProperty(owner, name, { configurable: true, ...descriptor })
    return () => {
      if (original) Object.defineProperty(owner, name, original)
      else Reflect.deleteProperty(owner, name)
    }
  }
  const observers = new Set<() => void>()
  class Observer {
    private readonly targets = new Set<Element>()
    private readonly report = () => {
      const entries = [...this.targets].map(target => ({ target }) as ResizeObserverEntry)
      if (entries.length) this.callback(entries, this as unknown as ResizeObserver)
    }
    constructor(private readonly callback: ResizeObserverCallback) { observers.add(this.report) }
    observe(target: Element) { this.targets.add(target) }
    unobserve(target: Element) { this.targets.delete(target) }
    disconnect() { this.targets.clear(); observers.delete(this.report) }
  }
  const undo = [
    define(Element.prototype, 'clientHeight', { get(this: Element) { return isViewport(this) ? layout.height : 0 } }),
    define(Element.prototype, 'scrollHeight', { get(this: Element) { return isViewport(this) ? Math.max(layout.height, total(this)) : 0 } }),
    define(Element.prototype, 'scrollTop', {
      get(this: Element) { return isViewport(this) ? scrollTop(this) : 0 },
      set(this: Element, value: number) { offsets.set(this, Math.max(0, value)); offsets.set(this, scrollTop(this)) },
    }),
    define(Element.prototype, 'scrollTo', { writable: true, value(this: Element, { top = 0 }: ScrollToOptions) { this.scrollTop = top } }),
    define(Element.prototype, 'getBoundingClientRect', { writable: true, value(this: Element) { return rect(this) } }),
    define(globalThis, 'ResizeObserver', { writable: true, value: Observer }),
  ]
  layout.resize = () => [...observers].forEach(report => report())
  layout.restore = () => undo.forEach(run => run())
  return layout
}
