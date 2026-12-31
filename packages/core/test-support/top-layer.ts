/**
 * Gives jsdom popovers and modal dialogs, which it does not have: their methods, events, `popovertarget` buttons and
 * the `:popover-open` and `:modal` selectors. Nothing is drawn. Returns a function that takes them away again.
 */
export function installTopLayer(): () => void {
  const popovers = new WeakSet<Element>()
  const modals = new WeakSet<Element>()
  const element = Element.prototype
  const html = HTMLElement.prototype
  const dialog = HTMLDialogElement.prototype
  const restore: (() => void)[] = []
  const define = (target: object, name: string, descriptor: PropertyDescriptor) => {
    const before = Object.getOwnPropertyDescriptor(target, name)
    Object.defineProperty(target, name, { configurable: true, ...descriptor })
    restore.push(() => { before ? Object.defineProperty(target, name, before) : Reflect.deleteProperty(target, name) })
  }
  const method = (target: object, name: string, value: (this: never, ...args: never[]) => unknown) =>
    define(target, name, { writable: true, value })

  const change = (popover: HTMLElement, open: boolean) => {
    if (popovers.has(popover) === open) return
    const states = open ? { oldState: 'closed', newState: 'open' } : { oldState: 'open', newState: 'closed' }
    if (!popover.dispatchEvent(Object.assign(new Event('beforetoggle', { cancelable: open }), states))) return
    if (open) popovers.add(popover)
    else popovers.delete(popover)
    popover.dispatchEvent(Object.assign(new Event('toggle'), states))
  }

  const { matches } = element
  method(element, 'matches', function (this: Element, selector: string) {
    if (selector === ':popover-open') return popovers.has(this)
    if (selector === ':modal') return this.hasAttribute('open') && modals.has(this)
    return matches.call(this, selector)
  })
  // `popover` is a property too, which jsdom does not reflect.
  define(html, 'popover', {
    get(this: HTMLElement) { return this.getAttribute('popover') },
    set(this: HTMLElement, value: string | null) {
      if (value === null) this.removeAttribute('popover')
      else this.setAttribute('popover', value)
    },
  })
  method(html, 'showPopover', function (this: HTMLElement) { change(this, true) })
  method(html, 'hidePopover', function (this: HTMLElement) { change(this, false) })
  method(dialog, 'showModal', function (this: HTMLDialogElement) {
    modals.add(this)
    this.open = true
    ;(this.querySelector<HTMLElement>('[autofocus]') ?? this.querySelector<HTMLElement>('button, input, select, textarea, a[href]'))?.focus()
  })
  method(dialog, 'show', function (this: HTMLDialogElement) { this.open = true })
  method(dialog, 'close', function (this: HTMLDialogElement, returnValue?: string) {
    if (!this.open) return
    this.open = false
    if (returnValue !== undefined) this.returnValue = returnValue
    queueMicrotask(() => this.dispatchEvent(new Event('close')))
  })

  const onClick = (event: Event) => {
    const button = event.defaultPrevented || !(event.target instanceof Element) ? null : event.target.closest('button[popovertarget]')
    const popover = button && document.getElementById(button.getAttribute('popovertarget')!)
    if (popover) change(popover, !popovers.has(popover))
  }
  const shown = new Set<HTMLElement>()
  const onToggle = ({ target }: Event) => {
    if (target instanceof HTMLElement && popovers.has(target)) shown.add(target)
    else shown.delete(target as HTMLElement)
  }
  // Escape closes the newest `popover="auto"`, unless the page used the key itself.
  const onKeydown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.defaultPrevented) return
    const newest = [...shown].reverse().find(popover => popover.isConnected && popover.getAttribute('popover') !== 'manual')
    if (newest) change(newest, false)
  }
  window.addEventListener('click', onClick)
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('toggle', onToggle, true)
  restore.push(() => {
    window.removeEventListener('click', onClick)
    window.removeEventListener('keydown', onKeydown)
    window.removeEventListener('toggle', onToggle, true)
  })
  return () => { for (const undo of restore.splice(0).reverse()) undo() }
}
