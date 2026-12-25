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

/** Reads a stored value, also one written as JSON by the stored preference hooks. */
function storedTextSize(raw: string | null | undefined): TextSize | undefined {
  const size = raw?.trim().replace(/^"(.*)"$/, '$1')
  return isTextSize(size) ? size : undefined
}

export function parseTextSize(raw: string | null | undefined, fallback: TextSize = 'md'): TextSize {
  return storedTextSize(raw) ?? fallback
}

/** Apply `data-text-size` on the target element. Default `'md'` removes the attribute unless explicit. */
export function applyTextSize(
  target: HTMLElement | null | undefined,
  size: TextSize,
  options: { explicitDefault?: boolean } = {},
): boolean {
  if (!target || !isTextSize(size)) return false
  // From here on the size is the caller's choice, not the default of a customer theme.
  target.removeAttribute('data-um-theme-text-size')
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
  /** Size to use until the user chooses one. Without it, a size already on the target stays. */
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
  const store = createStoredPreference(options.storageKey ?? defaultTextSizeStorageKey)
  const defaultSize = isTextSize(options.defaultSize) ? options.defaultSize : undefined
  const resolveTarget = (): HTMLElement | null => {
    if (options.target !== undefined) return options.target
    return typeof document !== 'undefined' ? document.documentElement : null
  }

  const get = (): TextSize => parseTextSize(store.getSnapshot(), defaultSize)

  const syncDom = () => {
    // A chosen `md` stays on the element, so that it also wins over a larger size around it.
    applyTextSize(resolveTarget(), get(), { explicitDefault: storedTextSize(store.getSnapshot()) === 'md' })
  }

  // With nothing stored and no default here, a size that the server or a customer theme set is right.
  if (defaultSize || storedTextSize(store.getSnapshot())) syncDom()

  return {
    store,
    get,
    set(size: TextSize) {
      if (!isTextSize(size)) return
      store.set(size)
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

export interface TextSizeInitScriptOptions {
  /** Same key as in `createTextSizePreference`. */
  storageKey?: string
  /** Same default as in `createTextSizePreference`. */
  defaultSize?: TextSize
}

/**
 * Tiny synchronous inline script body for SSR `<head>` to restore the saved text size before
 * first paint, preventing layout shifts. Only accepts alphanumeric/dot/dash/underscore storage keys.
 */
export function renderTextSizeInitScript(options: string | TextSizeInitScriptOptions = {}): string {
  const { storageKey = defaultTextSizeStorageKey, defaultSize } = typeof options === 'string' ? { storageKey: options } : options
  if (!/^[\w.-]{1,120}$/.test(storageKey)) {
    throw new Error(`Invalid text size storage key: ${storageKey}`)
  }
  const key = JSON.stringify(storageKey)
  const fallback = isTextSize(defaultSize) && defaultSize !== 'md' ? JSON.stringify(defaultSize) : '""'
  return `(function(){var s=${fallback};try{var v=localStorage.getItem(${key});var m=/^\\s*"?(sm|md|lg|xl)"?\\s*$/.exec(v||"");if(m)s=m[1]}catch(e){}if(s){var r=document.documentElement;r.setAttribute("data-text-size",s);r.removeAttribute("data-um-theme-text-size")}})();`
}
