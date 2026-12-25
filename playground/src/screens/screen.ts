// Shared by every screen: what a request returns, common texts, dates and focus. No framework code.

export type ScreenLocale = 'en' | 'uk'
export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6

export type ScreenResult<T> = { status: 'ready'; data: T } | { status: 'empty' } | { status: 'error' }
export type ScreenState<T> = { status: 'loading' } | ScreenResult<T>
/** Your request. The signal is aborted when the screen closes or asks again. */
export type LoadScreen<T> = (locale: ScreenLocale, signal: AbortSignal) => Promise<ScreenResult<T>>

export interface ScreenProps<T> {
  locale?: ScreenLocale
  /** Level of the screen title. Keep 1 when the screen is a whole page. */
  headingLevel?: HeadingLevel
  /** Replaces the sample data with your own request. It runs once; give the screen a new key to load again. */
  load?: LoadScreen<T>
}

export const screenTexts = {
  en: {
    loading: 'Loading…',
    errorTitle: 'This page did not load',
    errorText: 'Check your connection and try again.',
    retry: 'Try again',
    reload: 'Check again',
  },
  uk: {
    loading: 'Завантаження…',
    errorTitle: 'Не вдалося завантажити сторінку',
    errorText: 'Перевірте з’єднання та спробуйте ще раз.',
    retry: 'Спробувати ще раз',
    reload: 'Перевірити ще раз',
  },
} satisfies Record<ScreenLocale, Record<string, string>>

/** Runs one request and reports its states. Returns a function that ignores the answer from then on. */
export function loadScreen<T>(
  load: LoadScreen<T>,
  locale: ScreenLocale,
  onState: (state: ScreenState<T>) => void,
): () => void {
  const request = new AbortController()
  onState({ status: 'loading' })
  void load(locale, request.signal)
    .catch((): ScreenResult<T> => ({ status: 'error' }))
    .then(result => {
      if (!request.signal.aborted) onState(result)
    })
  return () => request.abort()
}

/** Level of a heading inside a screen whose title has the given level. */
export function nextLevel(level: HeadingLevel): HeadingLevel {
  return Math.min(level + 1, 6) as HeadingLevel
}

/** Saves a text as a file, without a server. */
export function downloadFile({ name, type, text }: { name: string; type: string; text: string }): void {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  // The browser reads the address after this task.
  setTimeout(() => URL.revokeObjectURL(url))
}

/** Focuses the first match after the framework has drawn the new state, so focus is never lost with a removed button. */
export function focusAfterUpdate(root: () => ParentNode | null | undefined, selector: string): void {
  requestAnimationFrame(() => root()?.querySelector<HTMLElement>(selector)?.focus())
}

/**
 * Click and arrow keys for the tabs of Vue, Svelte and Angular, whose selected tab the screen owns.
 * Returns the tab to select, if any.
 */
export function tabFromEvent(event: Event): string | undefined {
  const tab = event.target instanceof Element ? event.target.closest<HTMLElement>('[role="tab"]') : null
  const list = tab?.closest('[role="tablist"]')
  if (!tab || !list) return undefined
  if (!(event instanceof KeyboardEvent)) return tab.dataset.key
  const tabs = [...list.querySelectorAll<HTMLElement>('[role="tab"]:not(:disabled)')]
  const forward = getComputedStyle(list).direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
  const back = forward === 'ArrowRight' ? 'ArrowLeft' : 'ArrowRight'
  const index = tabs.indexOf(tab)
  const next = event.key === forward ? tabs[(index + 1) % tabs.length]
    : event.key === back ? tabs.at(index - 1)
      : event.key === 'Home' ? tabs[0]
        : event.key === 'End' ? tabs.at(-1) : undefined
  if (!next) return undefined
  event.preventDefault()
  next.focus()
  return next.dataset.key
}

const intlLocales: Record<ScreenLocale, string> = { en: 'en-GB', uk: 'uk-UA' }

/** "1 course", "3 courses"; "1 курс", "3 курси", "5 курсів". English needs `one` and `other` only. */
export function countText(
  locale: ScreenLocale,
  count: number,
  forms: { one: string; few?: string; many?: string; other: string },
): string {
  const form = forms[new Intl.PluralRules(intlLocales[locale]).select(count) as keyof typeof forms] ?? forms.other
  return `${formatNumber(locale, count)} ${form}`
}

export function formatNumber(locale: ScreenLocale, value: number, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(intlLocales[locale], options).format(value)
}

/** A date such as "18 December 2026". Pass `true` to add the time. Times are shown for Kyiv. */
export function formatDate(locale: ScreenLocale, iso: string, withTime = false): string {
  return new Intl.DateTimeFormat(intlLocales[locale], {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
    timeZone: 'Europe/Kyiv',
  }).format(new Date(iso))
}
