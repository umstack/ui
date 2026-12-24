/** jsdom has no layout: give every slide a 100px track so scroll offsets mean something. */
export function stubCarouselLayout(): () => void {
  const slides = (viewport: Element) => [...viewport.children].filter(node => node.classList.contains('carousel-slide'))
  const perView = (viewport: Element) => Number(getComputedStyle(viewport.closest('.carousel')!).getPropertyValue('--carousel-slides-per-view')) || 1
  const stubs: Record<string, (element: Element) => number> = {
    offsetLeft: element => {
      const list = element.classList.contains('carousel-slide') ? slides(element.parentElement!) : []
      const at = list.indexOf(element)
      return at === -1 ? 0 : getComputedStyle(element).direction === 'rtl' ? -100 * at : 100 * at
    },
    offsetWidth: element => element.classList.contains('carousel-slide') ? 100 : 0,
    clientWidth: element => element.classList.contains('carousel-viewport') ? 100 * perView(element) : 0,
    scrollWidth: element => element.classList.contains('carousel-viewport') ? 100 * slides(element).length : 0,
  }
  const restore = Object.entries(stubs).map(([name, read]) => {
    const owner = name.startsWith('offset') ? HTMLElement.prototype : Element.prototype
    const original = Object.getOwnPropertyDescriptor(owner, name)!
    Object.defineProperty(owner, name, { configurable: true, get(this: Element) { return read(this) } })
    return () => Object.defineProperty(owner, name, original)
  })
  return () => restore.forEach(run => run())
}
