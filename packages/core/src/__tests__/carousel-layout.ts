/** jsdom has no layout: give every slide a 100px track, in CSS order, so scroll offsets mean something. */
export function stubCarouselLayout(): () => void {
  const slides = (viewport: Element) => [...viewport.children]
    .filter((node): node is HTMLElement => node.classList.contains('carousel-slide'))
    .sort((a, b) => Number(a.style.order) - Number(b.style.order))
  const perView = (viewport: Element) => Number(getComputedStyle(viewport.closest('.carousel')!).getPropertyValue('--carousel-slides-per-view')) || 1
  const vertical = (element: Element) => element.closest<HTMLElement>('.carousel')?.dataset.orientation === 'vertical'
  const isSlide = (element: Element) => element.classList.contains('carousel-slide')
  const isViewport = (element: Element) => element.classList.contains('carousel-viewport')
  const start = (element: Element) => isSlide(element) ? 100 * slides(element.parentElement!).indexOf(element as HTMLElement) : 0
  const extent = (element: Element) => isViewport(element) ? 100 * perView(element) : 0
  const length = (element: Element) => isViewport(element) ? 100 * slides(element).length : 0
  const stubs: Record<string, (element: Element) => number> = {
    offsetLeft: element => vertical(element) ? 0 : getComputedStyle(element).direction === 'rtl' ? -start(element) : start(element),
    offsetTop: element => vertical(element) ? start(element) : 0,
    offsetWidth: element => isSlide(element) ? 100 : 0,
    clientWidth: element => vertical(element) ? 100 : extent(element),
    clientHeight: element => vertical(element) ? extent(element) : 100,
    scrollWidth: element => vertical(element) ? 100 : length(element),
    scrollHeight: element => vertical(element) ? length(element) : 100,
  }
  const restore = Object.entries(stubs).map(([name, read]) => {
    const owner = name.startsWith('offset') ? HTMLElement.prototype : Element.prototype
    const original = Object.getOwnPropertyDescriptor(owner, name)!
    Object.defineProperty(owner, name, { configurable: true, get(this: Element) { return read(this) } })
    return () => Object.defineProperty(owner, name, original)
  })
  return () => restore.forEach(run => run())
}
