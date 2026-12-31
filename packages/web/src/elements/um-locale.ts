import '@umstack/core/css/locale'
import {
  createFilter,
  createI18nContext,
  defaultI18nContext,
  defineLocale,
  definePartialLocale,
  formatLocalizedNumber,
  getCollator,
  getDateFormatter,
  getFirstDayOfWeek,
  getListFormatter,
  getLocaleDirection,
  getNumberFormatter,
  getRelativeTimeFormatter,
  isRtlLocale,
  isValidPartialNumber,
  normalizeLocale,
  observeDocumentLocale,
  parseLocalizedNumber,
  resolveDefaultLocale,
} from '@umstack/core'
import type {
  FullLocaleDictionary,
  I18nConfig,
  I18nContextValue,
  LocaleDictionary,
  LocaleFilter,
  LocaleInfo,
  LocaleInput,
  LocalizedMessages,
  MessageKey,
  PartialLocalizedMessages,
  TextDirection,
} from '@umstack/core'

export {
  createFilter,
  createI18nContext,
  defaultI18nContext,
  defineLocale,
  definePartialLocale,
  formatLocalizedNumber,
  getCollator,
  getDateFormatter,
  getFirstDayOfWeek,
  getListFormatter,
  getLocaleDirection,
  getNumberFormatter,
  getRelativeTimeFormatter,
  isRtlLocale,
  isValidPartialNumber,
  normalizeLocale,
  parseLocalizedNumber,
}
export type {
  FullLocaleDictionary,
  I18nConfig,
  I18nContextValue,
  LocaleDictionary,
  LocaleFilter,
  LocaleInfo,
  LocaleInput,
  LocalizedMessages,
  MessageKey,
  PartialLocalizedMessages,
  TextDirection,
}

const LOCALE_TAG = 'um-locale'

function findParentLocale(element: Element | null | undefined, includeSelf = false): UmLocale | null {
  let cursor: Element | null | undefined = includeSelf ? element : element?.parentElement
  while (cursor) {
    if (cursor.localName === LOCALE_TAG && 'context' in cursor) return cursor as UmLocale
    cursor = cursor.parentElement
  }
  return null
}

/**
 * Custom element that scopes language, direction, locale dictionaries, and message overrides
 * for all descendant `um-*` elements. Can be nested and updated live without global state.
 */
export class UmLocale extends HTMLElement {
  static observedAttributes = ['lang', 'locale', 'dir']

  private _locales: LocaleInput | undefined
  private _messages: Readonly<PartialLocalizedMessages> | undefined
  private _context: I18nContextValue = createI18nContext()
  private _subscribers = new Set<() => void>()
  private _parentUnsub: (() => void) | undefined
  private _writingDir = false
  private _autoDir: TextDirection | undefined

  get locale(): string {
    return this._context.locale
  }
  set locale(value: string) {
    this.setAttribute('lang', value)
  }

  get direction(): TextDirection {
    return this._context.direction
  }

  get locales(): LocaleInput | undefined {
    return this._locales
  }
  set locales(value: LocaleInput | undefined) {
    this._locales = value
    this._recompute()
  }

  get messages(): Readonly<PartialLocalizedMessages> | undefined {
    return this._messages
  }
  set messages(value: Readonly<PartialLocalizedMessages> | undefined) {
    this._messages = value
    this._recompute()
  }

  get context(): I18nContextValue {
    return this._context
  }

  subscribe(listener: () => void): () => void {
    this._subscribers.add(listener)
    return () => {
      this._subscribers.delete(listener)
    }
  }

  connectedCallback() {
    this._adoptEarlyProperties()
    this._attachParent()
    this._recompute()
  }

  disconnectedCallback() {
    this._parentUnsub?.()
    this._parentUnsub = undefined
  }

  attributeChangedCallback(name: string) {
    if (name === 'dir') {
      if (this._writingDir) return
      // An external change to `dir` supersedes any previously auto-reflected value.
      this._autoDir = undefined
    }
    this._recompute()
  }

  /** Values that a script or a framework set before this element started would hide the setters. */
  private _adoptEarlyProperties() {
    const { locales, messages } = this
    if (Object.hasOwn(this, 'locales')) {
      delete (this as Partial<UmLocale>).locales
      this._locales = locales
    }
    if (Object.hasOwn(this, 'messages')) {
      delete (this as Partial<UmLocale>).messages
      this._messages = messages
    }
  }

  private _attachParent() {
    this._parentUnsub?.()
    this._parentUnsub = undefined
    const parent = findParentLocale(this, false)
    if (parent) {
      this._parentUnsub = parent.subscribe(() => this._recompute())
    }
  }

  private _recompute() {
    const parent = findParentLocale(this, false)?.context
    const attrLocale = this.getAttribute('locale')?.trim() || this.getAttribute('lang')?.trim() || undefined
    const attrDir = this.getAttribute('dir')?.toLowerCase()
    // rtl: checking explicit HTML dir attribute value on <um-locale>.
    const hasExplicitDir = (attrDir === 'rtl' || attrDir === 'ltr') && attrDir !== this._autoDir
    const explicitDir: TextDirection | undefined = hasExplicitDir ? attrDir : undefined
    const next = createI18nContext({
      locale: attrLocale,
      direction: explicitDir,
      locales: this._locales,
      messages: this._messages,
    }, parent)
    const changed = next.locale !== this._context.locale
      || next.direction !== this._context.direction
      || next.locales !== this._context.locales
      || next.messages !== this._context.messages
    this._context = next
    if (!explicitDir) {
      this._autoDir = next.direction
      if (this.getAttribute('dir') !== next.direction) {
        this._writingDir = true
        this.setAttribute('dir', next.direction)
        this._writingDir = false
      }
    }
    if (changed) {
      for (const listener of [...this._subscribers]) listener()
    }
  }
}

/** Resolve the active localization context for `element` (nearest `<um-locale>` or page/browser fallback). */
export function getElementI18n(element?: Element | null): I18nContextValue {
  const provider = findParentLocale(element, true)
  if (provider) return provider.context
  const info = resolveDefaultLocale(element)
  return defaultI18nContext(info.locale, info.direction)
}

/** Resolve the active `{ locale, direction }` for `element`. */
export function getElementLocale(element?: Element | null): LocaleInfo {
  const { locale, direction } = getElementI18n(element)
  return { locale, direction }
}

/**
 * Subscribe a custom element to live localization updates from its nearest `<um-locale>`
 * or ancestor `lang`/`dir` attributes and browser `languagechange`. Returns a cleanup function.
 */
export function observeElementI18n(
  element: Element,
  onChange: (context: I18nContextValue) => void,
  options?: { providerOnly?: boolean },
): () => void {
  const provider = findParentLocale(element, true)
  if (provider) {
    return provider.subscribe(() => onChange(provider.context))
  }
  let stop = options?.providerOnly
    ? () => {}
    : observeDocumentLocale(info => {
        onChange(defaultI18nContext(info.locale, info.direction))
      }, element)
  if (!customElements.get(LOCALE_TAG) && element.closest(LOCALE_TAG)) {
    // The provider is on the page and starts later than this element.
    let active = true
    const stopPage = stop
    stop = () => { active = false; stopPage() }
    void customElements.whenDefined(LOCALE_TAG).then(() => {
      if (!active) return
      stopPage()
      stop = observeElementI18n(element, onChange, options)
      onChange(getElementI18n(element))
    })
  }
  return () => stop()
}
