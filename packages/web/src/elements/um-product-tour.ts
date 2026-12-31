import '@umstack/core/css/button'
import '@umstack/core/css/product-tour'
import { ProductTourController, ProductTourState, featureHintTour, featureHintView, productTourView } from '@umstack/core'
import type { FeatureHintOptions, PopoverPlacement, ProductTourOptions, ProductTourView, TourStep, TourTarget } from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'

let nextId = 0

function parseSteps(value: string | null): TourStep[] {
  try {
    const parsed: unknown = JSON.parse(value ?? '[]')
    return Array.isArray(parsed)
      ? parsed.filter((step): step is TourStep => step && typeof step.target === 'string' && typeof step.title === 'string')
      : []
  } catch { return [] }
}

function create<K extends keyof HTMLElementTagNameMap>(tag: K, className: string) {
  const node = document.createElement(tag)
  node.className = className
  return node
}

function createAction(action: string, variant: string, color: string) {
  const button = create('button', 'btn')
  button.type = 'button'
  Object.assign(button.dataset, { size: 'sm', variant, color, tourAction: action })
  return button
}

/** An unchanged text must not touch the live region. */
function setText(node: HTMLElement, value: string) {
  if (node.textContent !== value) node.textContent = value
}

abstract class TourElement extends HTMLElement {
  protected readonly state = new ProductTourState(`um-product-tour-${++nextId}`)
  protected readonly titleNode = create('div', 'product-tour-title')
  protected readonly contentNode = create('div', 'product-tour-content')
  protected readonly nextButton = createAction('next', 'solid', 'primary')
  protected card!: HTMLElement
  private root: HTMLElement | undefined
  private controller: ProductTourController | undefined
  private events: AbortController | undefined
  private stopI18n: (() => void) | undefined
  private opened = false

  /** There is no `open` attribute, so page markup alone can never start a tour or show a hint. */
  get open() { return this.opened }
  set open(value: boolean) {
    if (value === this.opened) return
    this.opened = value
    this.patch()
  }
  close() { this.open = false }

  connectedCallback() {
    if (!this.controller) {
      this.root = create('div', 'product-tour')
      this.root.setAttribute('popover', 'manual')
      this.root.hidden = true
      this.card = create('div', 'product-tour-card')
      this.titleNode.id = `${this.state.id}-title`
      this.contentNode.id = `${this.state.id}-content`
      this.root.append(...this.build())
      this.append(this.root)
      this.controller = new ProductTourController(this.state, this.root, () => this.patch(), this.passive)
    }
    this.events?.abort()
    this.events = new AbortController()
    this.controller.connect(this.events.signal)
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.patch())
    this.patch()
  }
  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.events?.abort()
    // Putting the page back must not start the tour again.
    this.opened = false
    if (this.root) this.root.hidden = true
  }
  connectedMoveCallback() {
    // A state-preserving move keeps the current step.
  }
  attributeChangedCallback(_name: string, old: string | null, value: string | null) {
    if (old !== value) this.patch()
  }

  protected abstract readonly passive: boolean
  protected abstract build(): HTMLElement[]
  protected abstract read(): { options: ProductTourOptions; view: ProductTourView }
  protected abstract sync(view: ProductTourView): void

  protected text(name: string) { return this.getAttribute(name) ?? undefined }
  protected guideOptions() {
    return {
      open: this.opened,
      version: this.text('version'),
      disableAnimation: this.hasAttribute('disable-animation'),
      i18n: getElementI18n(this),
      onOpenChange: (open: boolean) => {
        if (this.emit('um-open-change', { open }, true)) this.open = open
        else this.patch()
      },
      onEnd: (details: object) => { this.emit('um-end', details) },
    }
  }
  protected emit(name: string, detail: object, cancelable = false) {
    return this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true, cancelable }))
  }
  protected patch() {
    if (!this.controller || !this.root || !this.isConnected) return
    const { options, view } = this.read()
    const i18n = options.i18n ?? getElementI18n(this)
    if (i18n.hasProvider) this.root.dir = i18n.direction
    else this.root.removeAttribute('dir')
    this.root.hidden = !view.open
    this.root.toggleAttribute('data-disable-animation', Boolean(options.disableAnimation))
    this.card.setAttribute('aria-labelledby', view.labelledBy)
    if (view.describedBy) this.card.setAttribute('aria-describedby', view.describedBy)
    else this.card.removeAttribute('aria-describedby')
    setText(this.titleNode, view.title)
    this.titleNode.hidden = !view.title
    setText(this.contentNode, view.content)
    this.contentNode.hidden = !view.content
    setText(this.nextButton, view.nextLabel)
    this.sync(view)
    this.controller.commit(options)
  }
}

export class UmProductTour extends TourElement {
  static observedAttributes = ['steps', 'version', 'previous-label', 'next-label', 'done-label', 'skip-label', 'disable-animation']
  protected readonly passive = false
  private stepData: readonly TourStep[] = []
  private progressFormatter: ProductTourOptions['formatProgress']
  private readonly progress = create('div', 'product-tour-progress')
  private readonly skipButton = createAction('skip', 'light', 'default')
  private readonly previousButton = createAction('previous', 'bordered', 'default')

  get steps() { return [...this.stepData] }
  set steps(value: readonly TourStep[]) { this.stepData = [...value]; this.patch() }
  get formatProgress() { return this.progressFormatter }
  set formatProgress(value: ProductTourOptions['formatProgress']) { this.progressFormatter = value; this.patch() }
  start() { this.open = true }

  override attributeChangedCallback(name: string, old: string | null, value: string | null) {
    if (name === 'steps' && old !== value) this.stepData = parseSteps(value)
    super.attributeChangedCallback(name, old, value)
  }

  protected build() {
    const ring = create('div', 'product-tour-ring')
    ring.setAttribute('aria-hidden', 'true')
    this.card.setAttribute('role', 'dialog')
    this.card.tabIndex = -1
    this.progress.id = `${this.state.id}-progress`
    const text = document.createElement('div')
    text.setAttribute('aria-live', 'polite')
    text.setAttribute('aria-atomic', 'true')
    text.append(this.progress, this.titleNode, this.contentNode)
    const actions = create('div', 'product-tour-actions')
    actions.append(this.skipButton, this.previousButton, this.nextButton)
    this.card.append(text, actions)
    return [ring, this.card]
  }
  protected read() {
    const options: ProductTourOptions = {
      ...this.guideOptions(),
      steps: this.stepData,
      previousLabel: this.text('previous-label'),
      nextLabel: this.text('next-label'),
      doneLabel: this.text('done-label'),
      skipLabel: this.text('skip-label'),
      formatProgress: this.progressFormatter,
      onStepChange: (index, step) => { this.emit('um-step-change', { index, step }) },
    }
    return { options, view: productTourView(this.state, options) }
  }
  protected sync(view: ProductTourView) {
    setText(this.progress, view.progress)
    setText(this.skipButton, view.skipLabel)
    this.skipButton.hidden = view.last
    setText(this.previousButton, view.previousLabel)
    this.previousButton.hidden = view.first
  }
}

export class UmFeatureHint extends TourElement {
  static observedAttributes = ['target', 'heading', 'content', 'placement', 'version', 'close-label', 'disable-animation']
  protected readonly passive = true
  private targetValue: TourTarget | undefined

  /** A selector, an element or a function. The `target` attribute accepts a selector. */
  get target() { return this.targetValue ?? this.text('target') }
  set target(value: TourTarget | undefined) { this.targetValue = value; this.patch() }
  show() { this.open = true }

  protected build() {
    this.card.setAttribute('role', 'group')
    const text = document.createElement('div')
    text.append(this.titleNode, this.contentNode)
    const actions = create('div', 'product-tour-actions')
    actions.append(this.nextButton)
    this.card.append(text, actions)
    return [this.card]
  }
  protected read() {
    const options: FeatureHintOptions = {
      ...this.guideOptions(),
      target: this.target,
      title: this.text('heading'),
      content: this.text('content'),
      placement: this.text('placement') as PopoverPlacement | undefined,
      closeLabel: this.text('close-label'),
    }
    return { options: featureHintTour(options), view: featureHintView(this.state, options) }
  }
  protected sync() {}
}
