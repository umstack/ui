import { createStoredPreference, type StoredPreferenceStore } from './stored-preference.js'

export const textSizes = ['sm', 'md', 'lg', 'xl'] as const
export type TextSize = (typeof textSizes)[number]

/** Scale multipliers matching `text-size.css`. */
export const textSizeScales: Readonly<Record<TextSize, number>> = {
  sm: 0.875,
  md: 1,
  lg: 1.25,
  xl: 1.5,
}

export const defaultTextSizeStorageKey = 'umstack.text-size'

export function isTextSize(value: unknown): value is TextSize {
  return typeof value === 'string' && (textSizes as readonly string[]).includes(value)
}

export function parseTextSize(raw: string | null | undefined, fallback: TextSize = 'md'): TextSize {
  if (!raw) return fallback
  const trimmed = raw.trim().replace(/^"(.*)"$/, '$1')
  return isTextSize(trimmed) ? trimmed : fallback
}

/** Apply `data-text-size` on the target element. Default `'md'` removes the attribute unless explicit. */
export function applyTextSize(
  target: HTMLElement | null | undefined,
  size: TextSize,
  options: { explicitDefault?: boolean } = {},
): boolean {
  if (!target || !isTextSize(size)) return false
  if (size === 'md' && !options.explicitDefault) {
    target.removeAttribute('data-text-size')
  } else {
    target.setAttribute('data-text-size', size)
  }
  return true
}

export function readTextSize(target: Element | null | undefined): TextSize {
  if (!target) return 'md'
  const scoped = target.closest('[data-text-size]')
  return parseTextSize(scoped?.getAttribute('data-text-size'))
}

export interface TextSizePreferenceOptions {
  storageKey?: string
  defaultSize?: TextSize
  target?: HTMLElement | null
}

export interface TextSizePreference {
  get: () => TextSize
  set: (size: TextSize) => void
  reset: () => void
  subscribe: (listener: (size: TextSize) => void) => () => void
  readonly store: StoredPreferenceStore
}

/**
 * Persistent user text-size preference backed by `createStoredPreference` (localStorage +
 * in-memory fallback + cross-tab sync). Automatically updates `data-text-size` on the target element.
 */
export function createTextSizePreference(options: TextSizePreferenceOptions = {}): TextSizePreference {
  const storageKey = options.storageKey ?? defaultTextSizeStorageKey
  const defaultSize = isTextSize(options.defaultSize) ? options.defaultSize : 'md'
  const store = createStoredPreference(storageKey)
  const resolveTarget = (): HTMLElement | null => {
    if (options.target !== undefined) return options.target
    return typeof document !== 'undefined' ? document.documentElement : null
  }

  const get = (): TextSize => parseTextSize(store.getSnapshot(), defaultSize)

  const syncDom = () => {
    applyTextSize(resolveTarget(), get())
  }

  // Sync initial DOM state when running in a browser.
  syncDom()

  return {
    store,
    get,
    set(size: TextSize) {
      if (!isTextSize(size)) return
      if (size === defaultSize) {
        store.remove()
      } else {
        store.set(size)
      }
      syncDom()
    },
    reset() {
      store.remove()
      syncDom()
    },
    subscribe(listener: (size: TextSize) => void): () => void {
      return store.subscribe(() => {
        syncDom()
        listener(get())
      })
    },
  }
}

/**
 * Tiny synchronous inline script body for SSR `<head>` to restore the saved text size before
 * first paint, preventing layout shifts. Only accepts alphanumeric/dot/dash/underscore storage keys.
 */
export function renderTextSizeInitScript(storageKey = defaultTextSizeStorageKey): string {
  if (!/^[\w.-]{1,120}$/.test(storageKey)) {
    throw new Error(`Invalid text size storage key: ${storageKey}`)
  }
  const key = JSON.stringify(storageKey)
  return `(function(){try{var v=localStorage.getItem(${key});if(v==="sm"||v==="lg"||v==="xl"){document.documentElement.setAttribute("data-text-size",v)}}catch(e){}})();`
}
