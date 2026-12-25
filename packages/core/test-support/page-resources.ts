/**
 * Counts what the page holds on to: nodes, event listeners, observers, intervals and animation frames. A listener counts while it can
 * still be called, so not after `removeEventListener`, an aborted `signal`, a `once` call, or on an element that has
 * left the page. `read()` names every group, for example `{ nodes: 12, 'listeners: window keydown': 1 }`.
 */
export function trackPageResources(): { read: () => Record<string, number>; stop: () => void } {
  type Listener = EventListenerOrEventListenerObject
  const listeners = new Map<EventTarget, Map<string, Map<Listener, () => void>>>()
  const observers = new Map<object, Set<Node>>()
  const intervals = new Set<unknown>()
  const frames = new Set<number>()
  const undo: (() => void)[] = []

  const replace = <T extends object, K extends keyof T>(owner: T, name: K, make: (original: T[K]) => T[K]) => {
    const own = Object.getOwnPropertyDescriptor(owner, name)
    const original = owner[name]
    Object.defineProperty(owner, name, { configurable: true, writable: true, value: make(original) })
    undo.push(() => own ? Object.defineProperty(owner, name, own) : Reflect.deleteProperty(owner, name))
  }

  const keyOf = (type: string, options?: boolean | EventListenerOptions) =>
    `${type}${(typeof options === 'boolean' ? options : options?.capture) ? ' (capture)' : ''}`
  const forget = (target: EventTarget, key: string, listener: Listener) => {
    const entry = listeners.get(target)?.get(key)
    entry?.get(listener)?.()
    entry?.delete(listener)
  }
  // The test environment gives `window` its own copies of these methods.
  const owners = [EventTarget.prototype, window].filter((owner, index) => index === 0 || Object.hasOwn(owner, 'addEventListener'))
  for (const owner of owners as EventTarget[]) {
    replace(owner, 'addEventListener', original => function (this: EventTarget, type, listener, options) {
      const target = this ?? window
      original.call(target, type, listener, options)
      const settings = typeof options === 'object' ? options : undefined
      if (!listener || settings?.signal?.aborted || target instanceof AbortSignal) return
      const key = keyOf(type, options)
      const byKey = listeners.get(target) ?? new Map<string, Map<Listener, () => void>>()
      listeners.set(target, byKey)
      const entry = byKey.get(key) ?? new Map<Listener, () => void>()
      byKey.set(key, entry)
      if (entry.has(listener)) return
      const onEnd = () => forget(target, key, listener)
      settings?.signal?.addEventListener('abort', onEnd, { once: true })
      if (settings?.once) original.call(target, type, onEnd, { once: true, capture: settings.capture })
      entry.set(listener, () => settings?.signal?.removeEventListener('abort', onEnd))
    })
    replace(owner, 'removeEventListener', original => function (this: EventTarget, type, listener, options) {
      const target = this ?? window
      original.call(target, type, listener, options)
      if (listener) forget(target, keyOf(type, options), listener)
    })
  }

  replace(MutationObserver.prototype, 'observe', original => function (this: MutationObserver, target, options) {
    original.call(this, target, options)
    observers.set(this, (observers.get(this) ?? new Set()).add(target))
  })
  replace(MutationObserver.prototype, 'disconnect', original => function (this: MutationObserver) {
    original.call(this)
    observers.delete(this)
  })
  replace(globalThis, 'setInterval', original => ((...args: Parameters<typeof setInterval>) => {
    const id = original(...args)
    intervals.add(id)
    return id
  }) as typeof setInterval)
  replace(globalThis, 'clearInterval', original => (id => {
    intervals.delete(id)
    original(id)
  }) as typeof clearInterval)
  replace(globalThis, 'requestAnimationFrame', original => callback => {
    const id = original(time => {
      frames.delete(id)
      callback(time)
    })
    frames.add(id)
    return id
  })
  replace(globalThis, 'cancelAnimationFrame', original => id => {
    frames.delete(id)
    original(id)
  })

  const isHeld = (target: EventTarget) => !(target instanceof Node) || target.isConnected
  const labelOf = (target: EventTarget) => target === window ? 'window' : target === document ? 'document'
    : target instanceof Element ? target.localName : target.constructor.name

  return {
    read() {
      const counts: Record<string, number> = { nodes: document.querySelectorAll('*').length }
      const add = (name: string, count: number) => { if (count) counts[name] = (counts[name] ?? 0) + count }
      for (const [target, byKey] of listeners) {
        if (isHeld(target)) for (const [key, entry] of byKey) add(`listeners: ${labelOf(target)} ${key}`, entry.size)
      }
      add('observers', [...observers.values()].filter(targets => [...targets].some(isHeld)).length)
      add('intervals', intervals.size)
      add('animation frames', frames.size)
      return counts
    },
    stop() { for (const step of undo.splice(0).reverse()) step() },
  }
}
