import {
  CarouselController,
  carouselNextIcon,
  carouselPauseIcon,
  carouselPlayIcon,
  carouselPreviousIcon,
  carouselStyle,
} from '@umstack/core'
import type { CarouselLabels, CarouselOptions, I18nContextValue } from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import '@umstack/core/css/carousel'

export type { CarouselLabels, CarouselOptions, CarouselSlideOptions } from '@umstack/core'

function createIcon(path: string, filled = false): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('fill', filled ? 'currentColor' : 'none')
  if (!filled) {
    svg.setAttribute('stroke', 'currentColor')
    svg.setAttribute('stroke-width', '2')
  }
  const shape = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  shape.setAttribute('d', path)
  svg.append(shape)
  return svg
}

function createPart(tag: 'button' | 'div', name: string, attributes: Record<string, string>): HTMLElement {
  const part = document.createElement(tag)
  part.className = `carousel-${name}`
  for (const [key, value] of Object.entries(attributes)) part.setAttribute(key, value)
  return part
}

/** Slides are um-carousel-slide children. Fires um-change with the first visible slide's index. */
export class UmCarousel extends HTMLElement {
  static observedAttributes = ['index', 'label', 'aria-labelledby', 'slides-per-view', 'slides-per-move', 'loop', 'orientation',
    'mouse-drag', 'autoplay', 'autoplay-interval', 'hide-controls', 'hide-indicators', 'disable-animation']

  private root: HTMLElement | undefined
  private readonly rotation = createPart('button', 'rotation', { type: 'button', hidden: '' })
  private readonly previous = createPart('button', 'previous', { type: 'button', hidden: '' })
  private readonly next = createPart('button', 'next', { type: 'button', hidden: '' })
  private readonly viewport = createPart('div', 'viewport', { role: 'group' })
  private readonly indicators = createPart('div', 'indicators', { role: 'group', hidden: '' })
  private readonly status = createPart('div', 'status', { 'aria-live': 'polite', 'aria-atomic': 'true' })
  private controller: CarouselController | undefined
  private observer: MutationObserver | undefined
  private i18nUnsub: (() => void) | undefined
  private i18n: I18nContextValue | undefined
  private localized: Partial<CarouselLabels> | undefined

  /** The controlled first visible slide. Undefined leaves the position to the element. */
  get index(): number | undefined { return this.number('index') }
  set index(value: number | undefined) {
    if (value === undefined) this.removeAttribute('index')
    else this.setAttribute('index', String(value))
  }
  get labels(): Partial<CarouselLabels> | undefined { return this.localized }
  set labels(value: Partial<CarouselLabels> | undefined) {
    this.localized = value
    this.patch()
  }

  connectedCallback() {
    if (!this.root) this.build()
    this.observer?.disconnect()
    this.observer = new MutationObserver(() => { this.adopt(); this.controller!.sync() })
    this.observer.observe(this, { childList: true })
    this.adopt()
    this.i18n = getElementI18n(this)
    this.i18nUnsub?.()
    this.i18nUnsub = observeElementI18n(this, next => {
      this.i18n = next
      this.controller?.sync()
    })
    this.patch()
    this.controller!.connect()
  }

  disconnectedCallback() {
    this.observer?.disconnect()
    this.i18nUnsub?.()
    this.i18nUnsub = undefined
    this.controller?.disconnect()
  }

  attributeChangedCallback() { if (this.isConnected) this.patch() }

  private build() {
    const play = createIcon(carouselPlayIcon, true)
    const pause = createIcon(carouselPauseIcon, true)
    play.classList.add('carousel-play')
    pause.classList.add('carousel-pause')
    this.rotation.append(play, pause)
    this.previous.append(createIcon(carouselPreviousIcon))
    this.next.append(createIcon(carouselNextIcon))
    this.root = document.createElement('section')
    this.root.className = 'carousel'
    this.root.append(this.viewport, this.status)
    this.append(this.root)
    this.controller = new CarouselController(this.root, () => this.options())
  }

  private adopt() {
    for (const node of [...this.children]) {
      if (node.localName === 'um-carousel-slide') this.viewport.append(node)
    }
  }

  private number(name: string): number | undefined {
    const value = this.getAttribute(name)
    if (value === null || value.trim() === '') return undefined
    const result = Number(value)
    return Number.isFinite(result) ? result : undefined
  }

  private get vertical(): boolean { return this.getAttribute('orientation') === 'vertical' }

  private options(): CarouselOptions {
    return {
      label: this.getAttribute('label') ?? '',
      index: this.index,
      defaultIndex: this.number('default-index'),
      slidesPerView: this.number('slides-per-view'),
      slidesPerMove: this.number('slides-per-move'),
      loop: this.hasAttribute('loop'),
      orientation: this.vertical ? 'vertical' : 'horizontal',
      mouseDrag: this.hasAttribute('mouse-drag'),
      autoplay: this.hasAttribute('autoplay'),
      autoplayInterval: this.number('autoplay-interval'),
      labels: this.localized,
      i18n: this.i18n,
      onIndexChange: index => {
        this.dispatchEvent(new CustomEvent('um-change', { detail: { index }, bubbles: true, composed: true }))
      },
    }
  }

  private patch() {
    const root = this.root
    if (!root) return
    for (const [target, source] of [['aria-label', 'label'], ['aria-labelledby', 'aria-labelledby']] as const) {
      const value = this.getAttribute(source)
      if (value === null) root.removeAttribute(target)
      else root.setAttribute(target, value)
    }
    const slides = carouselStyle({ slidesPerView: this.number('slides-per-view') })['--carousel-slides-per-view']
    if (slides === undefined) root.style.removeProperty('--carousel-slides-per-view')
    else root.style.setProperty('--carousel-slides-per-view', slides)
    root.dataset.orientation = this.vertical ? 'vertical' : 'horizontal'
    root.toggleAttribute('data-disable-animation', this.hasAttribute('disable-animation'))

    const controls = !this.hasAttribute('hide-controls')
    this.place(this.rotation, this.hasAttribute('autoplay'), this.viewport)
    this.place(this.previous, controls, this.viewport)
    this.place(this.next, controls, this.viewport)
    this.place(this.indicators, !this.hasAttribute('hide-indicators'), this.status)
    this.controller?.sync()
  }

  /** Move only parts that change, so an attribute update never drops focus. */
  private place(part: HTMLElement, shown: boolean, before: HTMLElement) {
    if (!shown) part.remove()
    else if (part.parentNode !== this.root) {
      this.root!.insertBefore(part, part === this.rotation ? this.root!.firstChild : before)
    }
  }
}

export class UmCarouselSlide extends HTMLElement {
  static observedAttributes = ['label', 'thumbnail']

  connectedCallback() {
    this.classList.add('carousel-slide')
    this.setAttribute('role', 'group')
    this.patch()
  }

  attributeChangedCallback() { this.patch() }

  private patch() {
    for (const name of ['label', 'thumbnail'] as const) {
      const value = this.getAttribute(name)
      if (value === null) delete this.dataset[name]
      else this.dataset[name] = value
    }
  }
}
