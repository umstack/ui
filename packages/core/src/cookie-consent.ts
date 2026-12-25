import { DialogController } from './dialog.js'
import type { OverlayQueue } from './overlay-queue.js'

export interface CookieCategory {
  id: string
  label: string
  description?: string
  required?: boolean
  defaultEnabled?: boolean
}

export type CookieConsentChoice = 'accept-all' | 'reject-all' | 'custom'

export interface CookieConsentOptions {
  open?: boolean
  defaultOpen?: boolean
  /** When true, opens as a centered modal dialog; otherwise opens as a non-blocking bottom window. Defaults to false. */
  modal?: boolean
  placement?: 'bottom' | 'center'
  title?: string
  description?: string
  categories?: readonly CookieCategory[]
  value?: Readonly<Record<string, boolean>>
  acceptAllLabel?: string
  rejectAllLabel?: string
  customizeLabel?: string
  saveLabel?: string
  /** Optional localStorage key for remembering saved cookie choices. */
  storageKey?: string
  queue?: boolean | OverlayQueue
  disableAnimation?: boolean
  onOpenChange?: (open: boolean) => void
  onSave?: (preferences: Record<string, boolean>, choice: CookieConsentChoice) => void
}

export const defaultCookieCategories: readonly CookieCategory[] = [
  { id: 'essential', label: 'Essential', description: 'Required for core site security and functionality.', required: true, defaultEnabled: true },
  { id: 'preferences', label: 'Preferences', description: 'Remembers language and display settings.', defaultEnabled: false },
  { id: 'analytics', label: 'Analytics', description: 'Helps us understand aggregate site usage.', defaultEnabled: false },
  { id: 'marketing', label: 'Marketing', description: 'Used to measure campaign effectiveness.', defaultEnabled: false },
]

function readStored(key: string | undefined): Record<string, boolean> | undefined {
  if (!key || typeof localStorage === 'undefined') return undefined
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return undefined
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return undefined
    const result: Record<string, boolean> = {}
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'boolean') result[k] = v
    }
    return result
  } catch {
    return undefined
  }
}

function writeStored(key: string | undefined, value: Record<string, boolean>) {
  if (!key || typeof localStorage === 'undefined') return
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* quota or privacy mode */ }
}

let nextCookieConsentId = 0

/**
 * Framework-free controller for a cookie choice window with visually and functionally
 * equal "Accept all" and "Reject all" buttons plus category customization (item 606).
 */
export class CookieConsentController {
  private readonly id = `um-cookie-consent-${++nextCookieConsentId}`
  private events: AbortController | undefined
  private dialogController: DialogController | undefined
  private initialized = false
  private internalOpen = true
  private customizing = false
  private draft: Record<string, boolean> = {}

  private dialog!: HTMLDialogElement
  private headingEl!: HTMLHeadingElement
  private descEl!: HTMLParagraphElement
  private categoriesEl!: HTMLDivElement
  private rejectBtn!: HTMLButtonElement
  private acceptBtn!: HTMLButtonElement
  private customizeBtn!: HTMLButtonElement
  private saveBtn!: HTMLButtonElement

  constructor(
    readonly root: HTMLElement,
    private readOptions: () => CookieConsentOptions,
  ) {}

  private get doc(): Document { return this.root.ownerDocument }

  connect() {
    this.disconnect()
    this.events = new AbortController()
    const { signal } = this.events
    this.build()

    this.dialogController = new DialogController(this.dialog, this.id)
    this.dialogController.connect(signal)

    this.acceptBtn.addEventListener('click', () => this.commitAll(true, 'accept-all'), { signal })
    this.rejectBtn.addEventListener('click', () => this.commitAll(false, 'reject-all'), { signal })
    this.customizeBtn.addEventListener('click', () => {
      this.customizing = !this.customizing
      this.sync()
    }, { signal })
    this.saveBtn.addEventListener('click', () => this.commitDraft(), { signal })

    this.categoriesEl.addEventListener('change', event => {
      const input = event.target instanceof HTMLInputElement ? event.target : null
      if (!input || !input.dataset.cookieCategory) return
      this.draft[input.dataset.cookieCategory] = input.checked
    }, { signal })

    this.sync()
  }

  disconnect() {
    this.events?.abort()
    this.events = undefined
    this.dialogController = undefined
  }

  sync() {
    if (!this.dialog) return
    const opts = this.readOptions()
    const categories = opts.categories?.length ? opts.categories : defaultCookieCategories

    if (!this.initialized) {
      this.initialized = true
      const stored = readStored(opts.storageKey)
      this.internalOpen = opts.defaultOpen !== undefined ? Boolean(opts.defaultOpen) : !stored
      this.draft = this.buildInitialDraft(categories, opts.value ?? stored)
    } else if (opts.value) {
      this.draft = this.buildInitialDraft(categories, opts.value)
    }

    const open = opts.open !== undefined ? Boolean(opts.open) : this.internalOpen
    const modal = Boolean(opts.modal)
    const placement = opts.placement ?? (modal ? 'center' : 'bottom')

    this.dialog.dataset.placement = placement
    if (opts.disableAnimation) this.dialog.setAttribute('data-disable-animation', '')
    else this.dialog.removeAttribute('data-disable-animation')

    this.headingEl.textContent = opts.title || 'Cookie preferences'
    this.descEl.textContent = opts.description || 'Choose which cookies you allow. Essential cookies stay on so the site works.'
    this.rejectBtn.textContent = opts.rejectAllLabel || 'Reject all'
    this.acceptBtn.textContent = opts.acceptAllLabel || 'Accept all'
    this.customizeBtn.textContent = opts.customizeLabel || 'Customize'
    this.customizeBtn.setAttribute('aria-expanded', String(this.customizing))
    this.saveBtn.textContent = opts.saveLabel || 'Save preferences'
    this.saveBtn.hidden = !this.customizing
    this.categoriesEl.hidden = !this.customizing

    if (this.customizing) {
      this.renderCategories(categories)
    }

    this.dialogController?.update({
      open,
      modal,
      dismissable: false,
      keyboardDismissDisabled: !modal,
      queue: opts.queue,
      headingSelector: '.cookie-consent-title',
      bodySelector: '.cookie-consent-description',
      onRequestClose: () => this.setOpen(false),
    })
  }

  private buildInitialDraft(categories: readonly CookieCategory[], source?: Readonly<Record<string, boolean>>): Record<string, boolean> {
    const result: Record<string, boolean> = {}
    for (const cat of categories) {
      result[cat.id] = cat.required ? true : (source?.[cat.id] ?? Boolean(cat.defaultEnabled))
    }
    return result
  }

  private commitAll(enabled: boolean, choice: 'accept-all' | 'reject-all') {
    const opts = this.readOptions()
    const categories = opts.categories?.length ? opts.categories : defaultCookieCategories
    const next: Record<string, boolean> = {}
    for (const cat of categories) {
      next[cat.id] = cat.required ? true : enabled
    }
    this.draft = next
    this.customizing = false
    writeStored(opts.storageKey, next)
    opts.onSave?.({ ...next }, choice)
    this.setOpen(false)
  }

  private commitDraft() {
    const opts = this.readOptions()
    const categories = opts.categories?.length ? opts.categories : defaultCookieCategories
    const next: Record<string, boolean> = {}
    for (const cat of categories) {
      next[cat.id] = cat.required ? true : Boolean(this.draft[cat.id])
    }
    this.draft = next
    this.customizing = false
    writeStored(opts.storageKey, next)
    opts.onSave?.({ ...next }, 'custom')
    this.setOpen(false)
  }

  private setOpen(next: boolean) {
    const opts = this.readOptions()
    if (opts.open === undefined) this.internalOpen = next
    opts.onOpenChange?.(next)
    this.sync()
  }

  private renderCategories(categories: readonly CookieCategory[]) {
    const doc = this.doc
    this.categoriesEl.replaceChildren(...categories.map(cat => {
      const row = doc.createElement('label')
      row.className = 'cookie-consent-category'

      const text = doc.createElement('span')
      text.className = 'cookie-consent-category-text'
      const name = doc.createElement('span')
      name.className = 'cookie-consent-category-label'
      name.textContent = cat.label
      text.append(name)
      if (cat.description) {
        const desc = doc.createElement('span')
        desc.className = 'cookie-consent-category-desc'
        desc.textContent = cat.description
        text.append(desc)
      }

      const input = doc.createElement('input')
      input.type = 'checkbox'
      input.setAttribute('role', 'switch')
      input.className = 'cookie-consent-switch'
      input.dataset.cookieCategory = cat.id
      input.checked = cat.required ? true : Boolean(this.draft[cat.id])
      input.disabled = Boolean(cat.required)

      row.append(text, input)
      return row
    }))
  }

  private build() {
    const doc = this.doc
    this.dialog = doc.createElement('dialog')
    this.dialog.className = 'cookie-consent'
    this.dialog.setAttribute('role', 'dialog')

    const header = doc.createElement('header')
    header.className = 'cookie-consent-header'
    this.headingEl = doc.createElement('h2')
    this.headingEl.className = 'cookie-consent-title'
    header.append(this.headingEl)

    this.descEl = doc.createElement('p')
    this.descEl.className = 'cookie-consent-description'

    this.categoriesEl = doc.createElement('div')
    this.categoriesEl.className = 'cookie-consent-categories'
    this.categoriesEl.id = `${this.id}-categories`
    this.categoriesEl.hidden = true

    const footer = doc.createElement('footer')
    footer.className = 'cookie-consent-actions'

    const equalGroup = doc.createElement('div')
    equalGroup.className = 'cookie-consent-equal-group'

    this.rejectBtn = doc.createElement('button')
    this.rejectBtn.type = 'button'
    this.rejectBtn.className = 'cookie-consent-equal-btn cookie-consent-reject'

    this.acceptBtn = doc.createElement('button')
    this.acceptBtn.type = 'button'
    this.acceptBtn.className = 'cookie-consent-equal-btn cookie-consent-accept'

    equalGroup.append(this.rejectBtn, this.acceptBtn)

    const secondaryGroup = doc.createElement('div')
    secondaryGroup.className = 'cookie-consent-secondary-group'

    this.customizeBtn = doc.createElement('button')
    this.customizeBtn.type = 'button'
    this.customizeBtn.className = 'cookie-consent-customize'
    this.customizeBtn.setAttribute('aria-controls', `${this.id}-categories`)

    this.saveBtn = doc.createElement('button')
    this.saveBtn.type = 'button'
    this.saveBtn.className = 'cookie-consent-equal-btn cookie-consent-save'
    this.saveBtn.hidden = true

    secondaryGroup.append(this.customizeBtn, this.saveBtn)
    footer.append(equalGroup, secondaryGroup)

    this.dialog.append(header, this.descEl, this.categoriesEl, footer)
    this.root.replaceChildren(this.dialog)
  }
}
