/**
 * jsdom has no `showPopover`, so it keeps every popover hidden, and a hidden element cannot take focus.
 * Returns a function that restores the prototype.
 */
export function mockPopover(): () => void {
  const prototype = HTMLElement.prototype
  const { matches } = prototype
  const isOpen = (node: Element) => (node as HTMLElement).style.display === 'block'
  const toggle = (newState: 'open' | 'closed') => function (this: HTMLElement) {
    if (isOpen(this) === (newState === 'open')) return
    this.dispatchEvent(Object.assign(new Event('beforetoggle'), { newState }))
    this.style.display = newState === 'open' ? 'block' : ''
  }
  Object.defineProperties(prototype, {
    showPopover: { configurable: true, value: toggle('open') },
    hidePopover: { configurable: true, value: toggle('closed') },
    matches: {
      configurable: true,
      value(this: Element, selector: string) { return selector === ':popover-open' ? isOpen(this) : matches.call(this, selector) },
    },
  })
  return () => { for (const name of ['showPopover', 'hidePopover', 'matches']) Reflect.deleteProperty(prototype, name) }
}
