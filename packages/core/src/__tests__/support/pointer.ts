type Point = readonly [x: number, y: number]

/** One finger on the screen, as `touch*` events. Returns whether the page stopped the browser's own scrolling. */
export function touchDrag(target: Element, points: readonly Point[], end: 'touchend' | 'touchcancel' = 'touchend', fingers = 1): boolean {
  const send = (type: string, [clientX, clientY]: Point, count = fingers) => {
    const touches = Array.from({ length: count }, (_, identifier) => ({ identifier, clientX, clientY, target }))
    const event = Object.assign(new Event(type, { bubbles: true, cancelable: true }), { touches, changedTouches: touches })
    target.dispatchEvent(event)
    return event.defaultPrevented
  }
  send('touchstart', points[0]!)
  const stopped = points.slice(1).map(point => send('touchmove', point))
  send(end, points.at(-1)!, 0)
  return stopped.includes(true)
}

/** A pointer that goes down on the target, moves along the points and leaves. */
export function pointerDrag(target: Element, points: readonly Point[], { type = 'touch', end = 'pointerup' }: { type?: string; end?: 'pointerup' | 'pointercancel' } = {}) {
  const send = (name: string, [clientX, clientY]: Point) => target.dispatchEvent(new PointerEvent(name, {
    clientX, clientY, pointerId: 1, pointerType: type, isPrimary: true, button: 0, bubbles: true, cancelable: true,
  }))
  send('pointerdown', points[0]!)
  for (const point of points.slice(1)) send('pointermove', point)
  send(end, points.at(-1)!)
}
