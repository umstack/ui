import { inlineArrowStep } from '@umstack/core'
import type { I18nContextValue } from '@umstack/core'
import '@umstack/core/css/stepper'
import { setAttr } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

let nextStepperItemId = 0
/** Steppers that lost a step since they last went over all of them. */
const incomplete = new WeakSet<UmStepper>()

export class UmStepper extends HTMLElement {
  static observedAttributes = ['active-step', 'default-active-step', 'label', 'disabled', 'error', 'orientation', 'disable-animation']
  private nav: HTMLElement | undefined
  private list: HTMLOListElement | undefined
  private internalActiveStep: string | undefined
  private initialized = false
  private observer: MutationObserver | undefined
  private listeners: AbortController | undefined
  private stopI18n: (() => void) | undefined
  private syncing = false

  get activeStep(): string | undefined { return this.getAttribute('active-step') ?? this.internalActiveStep }
  set activeStep(value: string | undefined) { if (value === undefined) this.removeAttribute('active-step'); else this.setAttribute('active-step', value) }

  connectedCallback() {
    if (!this.nav) {
      this.nav = document.createElement('nav')
      this.nav.className = 'stepper'
      this.list = document.createElement('ol')
      this.list.className = 'stepper-list'
      this.nav.append(this.list)
      this.append(this.nav)
    }
    this.listeners?.abort()
    this.listeners = new AbortController()
    this.nav.addEventListener('click', event => {
      const item = this.targetItem(event)
      if (item) this.select(item)
    }, { signal: this.listeners.signal })
    this.nav.addEventListener('keydown', event => this.keydown(event), { signal: this.listeners.signal })
    this.observer?.disconnect()
    this.observer = new MutationObserver(records => {
      if (records.some(record => record.type !== 'attributes' || record.target instanceof UmStepperItem)) this.sync()
    })
    this.observer.observe(this, { subtree: true, childList: true, characterData: true, attributes: true,
      attributeFilter: ['value', 'disabled', 'error', 'completed', 'title', 'description', 'error-message', 'panel-id', 'slot'] })
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.sync())
    this.sync()
  }

  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.observer?.disconnect()
    this.listeners?.abort()
  }
  attributeChangedCallback() { if (this.isConnected && this.nav) this.sync() }
  refresh() { if (this.isConnected) this.sync() }

  private items() {
    return Array.from(this.querySelectorAll<UmStepperItem>('um-stepper-item'))
      .filter(item => item instanceof UmStepperItem && item.closest('um-stepper') === this)
  }

  private sync() {
    if (!this.nav || !this.list || this.syncing) return
    this.syncing = true
    try {
      for (const node of [...this.childNodes]) {
        if (node === this.nav || !(node instanceof UmStepperItem)) continue
        this.list.append(node)
      }
      const entries = this.items()
      const enabled = entries.filter(item => !item.hasAttribute('disabled'))
      if (!this.initialized) { this.initialized = true; this.internalActiveStep = this.getAttribute('default-active-step') ?? undefined }
      const pendingItems = [...this.querySelectorAll('um-stepper-item')]
        .some(item => item.closest('um-stepper') === this && !(item instanceof UmStepperItem))
      if (!pendingItems && !this.hasAttribute('active-step') && !enabled.some(item => item.value === this.internalActiveStep)) this.internalActiveStep = enabled[0]?.value
      const activeIndex = entries.findIndex(item => item.value === this.activeStep)
      let focusable: UmStepperItem | undefined = enabled.find(item => item.value === this.activeStep) ?? enabled[0]
      if (this.hasAttribute('disabled')) focusable = undefined
      const disabled = this.hasAttribute('disabled')
      const error = this.hasAttribute('error')
      const i18n = getElementI18n(this)
      entries.forEach((item, index) => item.syncState(index, index === activeIndex,
        item.hasAttribute('completed') || index < activeIndex,
        disabled || item.hasAttribute('disabled'),
        item.hasAttribute('error') || error && index === activeIndex,
        item === focusable, i18n))
      incomplete.delete(this)
      this.nav.setAttribute('aria-label', this.getAttribute('label') ?? i18n.t('stepper.label', 'Progress'))
      this.nav.dataset.orientation = this.getAttribute('orientation') ?? 'horizontal'
      this.nav.dataset.disabled = String(this.hasAttribute('disabled'))
      if (this.hasAttribute('disable-animation')) this.nav.dataset.disableAnimation = ''
      else delete this.nav.dataset.disableAnimation
    } finally { this.syncing = false }
  }

  private targetItem(event: Event) {
    const button = (event.target as Element).closest<HTMLButtonElement>('.stepper-trigger')
    if (!button || button.disabled || button.closest('um-stepper') !== this) return
    return button.closest<UmStepperItem>('um-stepper-item') ?? undefined
  }

  private select(item: UmStepperItem) {
    if (this.hasAttribute('disabled') || item.hasAttribute('disabled') || item.value === this.activeStep) return
    if (!this.hasAttribute('active-step')) this.internalActiveStep = item.value
    this.sync()
    this.dispatchEvent(new CustomEvent('um-change', { detail: { activeStep: item.value }, bubbles: true, composed: true }))
  }

  private keydown(event: KeyboardEvent) {
    const item = this.targetItem(event)
    if (!item || this.hasAttribute('disabled')) return
    const enabled = this.items().filter(entry => !entry.hasAttribute('disabled'))
    const index = enabled.indexOf(item)
    const vertical = this.getAttribute('orientation') === 'vertical'
    const step = vertical
      ? event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : undefined
      : inlineArrowStep(event.key, this.nav!)
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? enabled.length - 1
      : step && (index + step + enabled.length) % enabled.length
    if (next === undefined || !enabled[next]) return
    event.preventDefault()
    enabled[next].querySelector<HTMLButtonElement>('.stepper-trigger')!.focus()
    this.select(enabled[next])
  }
}

/** Named icon/title/description/error-message slots retain their source nodes on updates. */
export class UmStepperItem extends HTMLElement {
  static observedAttributes = ['value', 'title', 'description', 'disabled', 'error', 'error-message', 'completed', 'panel-id', 'aria-label']
  private item: HTMLLIElement | undefined
  private readonly button = document.createElement('button')
  private readonly icon = document.createElement('span')
  private readonly number = document.createElement('span')
  private readonly check = document.createElement('span')
  private readonly errorIcon = document.createElement('span')
  private readonly pulse = document.createElement('span')
  private readonly caption = document.createElement('span')
  private readonly titleContent = document.createElement('span')
  private readonly description = document.createElement('span')
  private readonly errorMessage = document.createElement('span')
  private readonly text = { title: document.createTextNode(''), description: document.createTextNode(''), 'error-message': document.createTextNode('') }
  private observer: MutationObserver | undefined
  /** What the last `syncState` read and wrote. */
  private synced: { inputs: string; state: string } | undefined
  private owner: UmStepper | undefined
  get value(): string { return this.getAttribute('value') ?? '' }
  set value(value: string) { this.setAttribute('value', value) }

  connectedCallback() {
    if (!this.item) this.build()
    this.observer?.disconnect()
    this.observer = new MutationObserver(() => this.refreshOwner())
    this.observer.observe(this, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['slot'] })
    this.refreshOwner()
  }
  disconnectedCallback() {
    this.observer?.disconnect()
    if (this.owner) incomplete.add(this.owner)
    this.owner = this.synced = undefined
  }
  attributeChangedCallback() { if (this.isConnected && this.item) this.refreshOwner() }

  /** The other steps depend on what this one is, so a repeated notice needs no work on them. */
  private refreshOwner() {
    this.patch()
    const owner = this.closest('um-stepper')
    this.owner = owner instanceof UmStepper ? owner : undefined
    if (this.owner && (incomplete.has(this.owner) || this.synced?.inputs !== this.inputs())) this.owner.refresh()
  }

  /** Everything that `UmStepper` and `syncState` read. */
  private inputs() {
    const flags = (['value', 'aria-label', 'disabled', 'error', 'completed'] as const).map(name => this.getAttribute(name))
    return JSON.stringify([...flags, this.titleContent.textContent, this.icon.childNodes.length > 0, this.description.hidden, this.hasContent(this.errorMessage)])
  }

  syncState(index: number, current: boolean, completed: boolean, disabled: boolean, error: boolean, focusable: boolean, i18n: I18nContextValue) {
    if (!this.item) this.build()
    this.patch()
    completed &&= !error
    const stepText = i18n.t('stepper.step', 'Step {step}', { step: index + 1 })
    const title = this.titleContent.textContent?.trim() ?? ''
    const defaultLabel = title
      ? i18n.t('stepper.stepWithTitle', 'Step {step}: {title}', { step: index + 1, title })
      : `${stepText}: `
    const inputs = this.inputs()
    // The texts belong to it, because they change with the language.
    const state = JSON.stringify([index, current, completed, disabled, error, focusable, stepText, defaultLabel])
    const unchanged = this.synced?.inputs === inputs && this.synced.state === state
    this.synced = { inputs, state }
    if (unchanged) return
    this.item!.dataset.value = this.value
    this.item!.dataset.current = String(current)
    this.item!.dataset.completed = String(completed)
    this.item!.dataset.disabled = String(disabled)
    this.item!.dataset.error = String(error)
    this.button.disabled = disabled
    this.button.setAttribute('aria-disabled', String(disabled))
    if (current) this.button.setAttribute('aria-current', 'step')
    else this.button.removeAttribute('aria-current')
    this.button.tabIndex = focusable ? 0 : -1
    this.button.setAttribute('aria-label', this.getAttribute('aria-label') ?? defaultLabel)
    if (this.number.textContent !== String(index + 1)) this.number.textContent = String(index + 1)
    if (this.caption.textContent !== stepText) this.caption.textContent = stepText
    const hasIcon = this.icon.childNodes.length > 0
    this.number.hidden = completed || error || hasIcon
    this.icon.hidden = !hasIcon || completed || error
    this.check.hidden = !completed
    this.errorIcon.hidden = !error
    this.pulse.hidden = !current || error
    this.errorMessage.hidden = !error || !this.hasContent(this.errorMessage)
    const describedBy = [this.description.hidden ? '' : this.description.id, this.errorMessage.hidden ? '' : this.errorMessage.id].filter(Boolean).join(' ')
    if (describedBy) this.button.setAttribute('aria-describedby', describedBy)
    else this.button.removeAttribute('aria-describedby')
  }

  private build() {
    const id = `um-stepper-item-${++nextStepperItemId}`
    this.item = document.createElement('li')
    this.item.className = 'stepper-item'
    this.button.className = 'stepper-trigger'
    this.button.type = 'button'
    const circle = document.createElement('span')
    circle.className = 'stepper-circle'
    circle.setAttribute('aria-hidden', 'true')
    for (const [node, name] of [[this.number, 'number'], [this.icon, 'icon'], [this.check, 'check'], [this.errorIcon, 'error-icon'], [this.pulse, 'pulse']] as const) node.className = `stepper-${name}`
    const svg = (path: string) => {
      const node = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      node.setAttribute('viewBox', '0 0 24 24')
      node.setAttribute('fill', 'none')
      node.setAttribute('stroke', 'currentColor')
      node.setAttribute('stroke-width', '2')
      const mark = document.createElementNS('http://www.w3.org/2000/svg', 'path')
      mark.setAttribute('d', path)
      node.append(mark)
      return node
    }
    this.check.append(svg('m5 12 4 4L19 6'))
    this.errorIcon.append(svg('m12 3 10 18H2L12 3Z M12 9v5m0 3h.01'))
    circle.append(this.number, this.icon, this.check, this.errorIcon, this.pulse)
    const label = document.createElement('span')
    label.className = 'stepper-label'
    this.caption.className = 'stepper-caption'
    this.titleContent.className = 'stepper-title'
    this.titleContent.append(this.text.title)
    label.append(this.caption, this.titleContent)
    this.button.append(circle, label)
    this.description.className = 'stepper-description'
    this.description.id = `${id}-description`
    this.description.append(this.text.description)
    this.errorMessage.className = 'stepper-error-message'
    this.errorMessage.id = `${id}-error`
    this.errorMessage.setAttribute('role', 'status')
    this.errorMessage.append(this.text['error-message'])
    const connector = document.createElement('span')
    connector.className = 'stepper-connector'
    connector.setAttribute('aria-hidden', 'true')
    this.item.append(this.button, this.description, this.errorMessage, connector)
    this.append(this.item)
  }

  private hasContent(node: HTMLElement) { return Boolean(node.textContent?.trim()) || node.children.length > 0 }

  private patch() {
    if (this.adoptsNothing()) {
      for (const name of ['title', 'description', 'error-message'] as const) {
        const content = this.getAttribute(name) ?? ''
        if (this.text[name].data !== content) this.text[name].data = content
      }
    } else this.adopt()
    this.description.toggleAttribute('hidden', !this.hasContent(this.description))
    setAttr(this.button, 'aria-controls', this.getAttribute('panel-id') || null)
  }

  /** The usual step has only attributes, so there is no slotted node to look for. */
  private adoptsNothing() {
    const only = (parent: Node, child: Node) => parent.firstChild === child && parent.lastChild === child
    return only(this, this.item!) && only(this.titleContent, this.text.title) && only(this.description, this.text.description)
      && only(this.errorMessage, this.text['error-message']) && !this.icon.firstChild
  }

  private adopt() {
    const slots = { title: this.titleContent, description: this.description, 'error-message': this.errorMessage, icon: this.icon }
    const internal = new Set<Node>([this.item!, ...Object.values(this.text)])
    const nodes = [...this.childNodes, ...Object.values(slots).flatMap(slot => [...slot.childNodes])]
    for (const node of nodes) {
      if (internal.has(node)) continue
      const name = node instanceof Element ? node.getAttribute('slot') : null
      const target = name && Object.prototype.hasOwnProperty.call(slots, name) ? slots[name as keyof typeof slots] : this.titleContent
      if (node.parentNode !== target) target.append(node)
    }
    for (const name of ['title', 'description', 'error-message'] as const) {
      const hasSlot = [...slots[name].childNodes].some(node => !internal.has(node) && (node instanceof Element || Boolean(node.textContent?.trim())))
      const content = hasSlot ? '' : this.getAttribute(name) ?? ''
      if (this.text[name].data !== content) this.text[name].data = content
    }
  }
}
