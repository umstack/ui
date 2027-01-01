import { DialogController } from './dialog.js'
import type { I18nContextValue } from './i18n/context.js'
import { englishI18n, labelTable } from './i18n/labels.js'
import { createButton, KeyedContent, safeHref, setText } from './overlay-parts.js'
import type { OverlayQueue } from './overlay-queue.js'
import { createStoredPreference, parseStoredPreference } from './stored-preference.js'

export interface CookieCategory {
  id: string
  label: string
  description?: string
  /** Always on and shown as locked. Every other category starts switched off. */
  required?: boolean
}

export type CookieConsentChoice = 'accept-all' | 'reject-all' | 'custom'

export interface CookieConsentOptions {
  /** Set it to open the window again later, for example from a "Cookie settings" link. */
  open?: boolean
  /** Defaults to open until `storageKey` holds an answer for every category. */
  defaultOpen?: boolean
  /** Block the page until the person decides. Defaults to false: a window at the bottom that leaves the page usable. */
  modal?: boolean
  placement?: 'bottom' | 'center'
  title?: string
  description?: string
  /** Address of your cookie or privacy policy. */
  policyHref?: string
  policyLabel?: string
  categories?: readonly CookieCategory[]
  /** The choice that is stored elsewhere, for example in the user's account. */
  value?: Readonly<Record<string, boolean>>
  acceptAllLabel?: string
  rejectAllLabel?: string
  customizeLabel?: string
  saveLabel?: string
  /** `localStorage` key for the choice. Read it with `readCookieConsent` before you load optional scripts. */
  storageKey?: string
  queue?: boolean | OverlayQueue
  disableAnimation?: boolean
  onOpenChange?: (open: boolean) => void
  onSave?: (preferences: Record<string, boolean>, choice: CookieConsentChoice) => void
  /** Texts of the page's locale provider. The text options win over it. */
  i18n?: I18nContextValue
}

const cookieConsentTexts = /* @__PURE__ */ labelTable<{ categories: readonly CookieCategory[] }>(({ t }) => ({
  categories: [
    {
      id: 'essential',
      label: t('cookieConsent.essential', 'Essential'),
      description: t('cookieConsent.essentialDescription', 'Needed for the site to work.'),
      required: true,
    },
    {
      id: 'preferences',
      label: t('cookieConsent.preferences', 'Preferences'),
      description: t('cookieConsent.preferencesDescription', 'Remember language and display settings.'),
    },
    {
      id: 'analytics',
      label: t('cookieConsent.analytics', 'Analytics'),
      description: t('cookieConsent.analyticsDescription', 'Show how people use the site.'),
    },
    {
      id: 'marketing',
      label: t('cookieConsent.marketing', 'Marketing'),
      description: t('cookieConsent.marketingDescription', 'Measure advertising campaigns.'),
    },
  ],
}))

/** The categories shown without `categories`. Pass `i18n` for their names in the language of the page. */
export function cookieCategories(i18n?: I18nContextValue): readonly CookieCategory[] {
  return cookieConsentTexts(undefined, i18n).categories
}

/** The categories shown without `categories`, in English. */
export const defaultCookieCategories: readonly CookieCategory[] = /* @__PURE__ */ cookieCategories()

function parseChoice(raw: string): Record<string, boolean> | undefined {
  const parsed: unknown = JSON.parse(raw)
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return undefined
  return Object.fromEntries(Object.entries(parsed).filter((entry): entry is [string, boolean] => typeof entry[1] === 'boolean'))
}

/** The choice that `CookieConsent` stored under this key, or `undefined` when the person has not decided. */
export function readCookieConsent(storageKey: string): Record<string, boolean> | undefined {
  return parseStoredPreference(createStoredPreference(storageKey).getSnapshot(), undefined, parseChoice)
}

let nextCookieConsentId = 0

/** A cookie choice window in which accepting and refusing look the same and take one press each. */
export class CookieConsentController {
  private readonly id = `um-cookie-consent-${++nextCookieConsentId}`
  private events: AbortController | undefined
  private dialogController: DialogController | undefined
  private initialized = false
  private internalOpen = true
  private customizing = false
  /** What the switches show; it becomes the choice only when the person saves. */
  private draft: Record<string, boolean> = {}
  private valueSignature: string | undefined

  private dialog!: HTMLDialogElement
  private headingEl!: HTMLHeadingElement
  private descEl!: HTMLParagraphElement
  private policyEl!: HTMLAnchorElement
  private categoriesEl!: HTMLDivElement
  private categoryRows!: KeyedContent
  private rejectBtn!: HTMLButtonElement
  private acceptBtn!: HTMLButtonElement
  private customizeBtn!: HTMLButtonElement
  private saveBtn!: HTMLButtonElement

  constructor(
    readonly root: HTMLElement,
    private readOptions: () => CookieConsentOptions,
  ) {}

  connect() {
    this.disconnect()
    this.events = new AbortController()
    const { signal } = this.events
    this.build()
    this.dialogController = new DialogController(this.dialog, this.id)
    this.dialogController.connect(signal)
    this.acceptBtn.addEventListener('click', () => this.save('accept-all', () => true), { signal })
    this.rejectBtn.addEventListener('click', () => this.save('reject-all', () => false), { signal })
    this.saveBtn.addEventListener('click', () => this.save('custom', id => Boolean(this.draft[id])), { signal })
    this.customizeBtn.addEventListener('click', () => {
      this.customizing = !this.customizing
      this.sync()
    }, { signal })
    this.categoriesEl.addEventListener('change', event => {
      const input = event.target
      if (input instanceof HTMLInputElement && input.dataset.cookieCategory) this.draft[input.dataset.cookieCategory] = input.checked
    }, { signal })
    this.sync()
  }

  disconnect() {
    this.events?.abort()
    this.events = undefined
    this.dialogController = undefined
  }

  sync() {
    if (!this.events) return
    const options = this.readOptions()
    const { t } = options.i18n ?? englishI18n
    const categories = this.categories(options)
    const signature = JSON.stringify(options.value)
    if (!this.initialized || signature !== this.valueSignature) {
      const saved = options.value ?? (options.storageKey ? readCookieConsent(options.storageKey) : undefined)
      this.draft = { ...saved }
      if (!this.initialized) {
        this.internalOpen = options.defaultOpen ?? categories.some(({ id, required }) => !required && saved?.[id] === undefined)
      }
      this.initialized = true
      this.valueSignature = signature
    }
    // An owner that stops controlling `open` leaves the window as it was.
    const open = this.internalOpen = options.open ?? this.internalOpen
    const modal = Boolean(options.modal)
    if (!open) this.customizing = false

    this.dialog.dataset.placement = options.placement ?? (modal ? 'center' : 'bottom')
    this.dialog.toggleAttribute('data-disable-animation', Boolean(options.disableAnimation))
    setText(this.headingEl, options.title || t('cookieConsent.title', 'Cookie preferences'))
    setText(this.descEl, options.description || t('cookieConsent.description', 'Choose which cookies you allow. Essential cookies stay on so the site works.'))
    const href = safeHref(options.policyHref)
    if (href) this.policyEl.setAttribute('href', href)
    else this.policyEl.removeAttribute('href')
    this.policyEl.hidden = !href
    setText(this.policyEl, options.policyLabel || t('cookieConsent.policy', 'Cookie policy'))
    setText(this.rejectBtn, options.rejectAllLabel || t('cookieConsent.rejectAll', 'Reject all'))
    setText(this.acceptBtn, options.acceptAllLabel || t('cookieConsent.acceptAll', 'Accept all'))
    setText(this.customizeBtn, options.customizeLabel || t('cookieConsent.customize', 'Customize'))
    this.customizeBtn.setAttribute('aria-expanded', String(this.customizing))
    setText(this.saveBtn, options.saveLabel || t('cookieConsent.save', 'Save preferences'))
    this.saveBtn.hidden = !this.customizing
    this.categoriesEl.hidden = !this.customizing
    this.renderCategories(categories)

    this.dialogController?.update({
      open,
      modal,
      keyboardDismissDisabled: !modal,
      queue: options.queue,
      headingSelector: '.cookie-consent-title',
      bodySelector: '.cookie-consent-description',
      // Focus on a button would be a suggestion, and Enter pressed out of habit would be an answer.
      initialFocus: () => this.dialog,
      onRequestClose: () => this.setOpen(false),
    })
  }

  private categories(options: CookieConsentOptions) {
    return options.categories?.length ? options.categories : cookieCategories(options.i18n)
  }

  private save(choice: CookieConsentChoice, enabled: (id: string) => boolean) {
    const options = this.readOptions()
    const chosen = Object.fromEntries(this.categories(options).map(({ id, required }) => [id, Boolean(required) || enabled(id)]))
    this.draft = { ...chosen }
    if (options.storageKey) createStoredPreference(options.storageKey).set(JSON.stringify(chosen))
    options.onSave?.(chosen, choice)
    this.setOpen(false)
  }

  private setOpen(open: boolean) {
    const options = this.readOptions()
    this.internalOpen = open
    options.onOpenChange?.(open)
    this.sync()
  }

  private renderCategories(categories: readonly CookieCategory[]) {
    const doc = this.root.ownerDocument
    this.categoryRows.render(categories, () => categories.map(category => {
      const row = doc.createElement('label')
      row.className = 'cookie-consent-category'
      const text = doc.createElement('span')
      text.className = 'cookie-consent-category-text'
      const name = doc.createElement('span')
      name.className = 'cookie-consent-category-label'
      name.textContent = category.label
      text.append(name)
      if (category.description) {
        const description = doc.createElement('span')
        description.className = 'cookie-consent-category-desc'
        description.textContent = category.description
        text.append(description)
      }
      const input = doc.createElement('input')
      input.type = 'checkbox'
      input.setAttribute('role', 'switch')
      input.className = 'cookie-consent-switch'
      input.dataset.cookieCategory = input.dataset.focusKey = category.id
      input.disabled = Boolean(category.required)
      row.append(text, input)
      return row
    }))
    for (const input of this.categoriesEl.querySelectorAll('input')) {
      input.checked = input.disabled || Boolean(this.draft[input.dataset.cookieCategory!])
    }
  }

  private build() {
    const doc = this.root.ownerDocument
    const dialog = this.dialog = doc.createElement('dialog')
    dialog.className = 'cookie-consent'
    dialog.tabIndex = -1
    // The browser then focuses the window itself, not its first button.
    dialog.setAttribute('autofocus', '')

    const header = doc.createElement('header')
    header.className = 'cookie-consent-header'
    this.headingEl = doc.createElement('h2')
    this.headingEl.className = 'cookie-consent-title'
    header.append(this.headingEl)
    this.descEl = doc.createElement('p')
    this.descEl.className = 'cookie-consent-description'
    this.policyEl = doc.createElement('a')
    this.policyEl.className = 'cookie-consent-policy'

    this.categoriesEl = doc.createElement('div')
    this.categoriesEl.className = 'cookie-consent-categories'
    this.categoriesEl.id = `${this.id}-categories`
    this.categoryRows = new KeyedContent(this.categoriesEl)

    this.rejectBtn = createButton(doc, 'cookie-consent-equal-btn cookie-consent-reject')
    this.acceptBtn = createButton(doc, 'cookie-consent-equal-btn cookie-consent-accept')
    const equalGroup = doc.createElement('div')
    equalGroup.className = 'cookie-consent-equal-group'
    equalGroup.append(this.rejectBtn, this.acceptBtn)

    this.customizeBtn = createButton(doc, 'cookie-consent-customize')
    this.customizeBtn.setAttribute('aria-controls', this.categoriesEl.id)
    this.saveBtn = createButton(doc, 'cookie-consent-equal-btn cookie-consent-save')
    const secondaryGroup = doc.createElement('div')
    secondaryGroup.className = 'cookie-consent-secondary-group'
    secondaryGroup.append(this.customizeBtn, this.saveBtn)

    const footer = doc.createElement('footer')
    footer.className = 'cookie-consent-actions'
    footer.append(equalGroup, secondaryGroup)
    dialog.append(header, this.descEl, this.policyEl, this.categoriesEl, footer)
    this.root.replaceChildren(dialog)
  }
}
