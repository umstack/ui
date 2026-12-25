import { vi } from 'vitest'

export interface FakeBox {
  left?: number
  top?: number
  width: number
  height?: number
}

/** jsdom has no layout. Gives an element the box a browser would report, and keeps reading it from `box`. */
export function placeElement(element: HTMLElement, box: () => FakeBox) {
  const read = () => {
    // A hidden element has no box, which is how fitting code can tell.
    if (element.closest('[hidden]')) return { left: 0, top: 0, width: 0, height: 0 }
    const { left = 0, top = 0, width, height = 0 } = box()
    return { left, top, width, height }
  }
  element.getBoundingClientRect = () => {
    const { left, top, width, height } = read()
    return { left, top, width, height, x: left, y: top, right: left + width, bottom: top + height, toJSON: () => ({}) }
  }
  Object.defineProperties(element, {
    offsetLeft: { configurable: true, get: () => read().left },
    offsetWidth: { configurable: true, get: () => read().width },
    offsetHeight: { configurable: true, get: () => read().height },
  })
}

/** ResizeObserver whose notifications a test sends itself. */
export function installFakeResizeObserver() {
  const live = new Map<object, { callback: ResizeObserverCallback; targets: Set<Element> }>()
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback: ResizeObserverCallback) { live.set(this, { callback, targets: new Set() }) }
    observe(target: Element) { live.get(this)?.targets.add(target) }
    unobserve(target: Element) { live.get(this)?.targets.delete(target) }
    disconnect() { live.get(this)?.targets.clear() }
  })
  return {
    /** Report a new content width of one element, or only that its size changed. */
    resize(target: Element, width?: number) {
      const size = width ?? target.getBoundingClientRect().width
      for (const [observer, { callback, targets }] of [...live]) {
        if (!targets.has(target)) continue
        callback([{
          target,
          contentRect: { width: size, height: 0 },
          contentBoxSize: [{ inlineSize: size, blockSize: 0 }],
        } as unknown as ResizeObserverEntry], observer as ResizeObserver)
      }
    },
    observed: () => [...live.values()].flatMap(({ targets }) => [...targets]),
  }
}
