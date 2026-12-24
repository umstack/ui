export const themeRoute = 'theme-builder'
const storageKey = 'umstack.playground.theme-builder'

export interface ThemePersistenceEnvironment {
  readonly location: Pick<Location, 'hash'>
  readonly history: Pick<History, 'state' | 'replaceState'>
  readonly getStorage: () => Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
}

export function themeHash(encoded: string): string {
  return encoded ? `#${themeRoute}/${encoded}` : `#${themeRoute}`
}

/** The theme this browser saved last, or an empty string. Its content is as untrusted as an address. */
export function readSavedTheme({ getStorage }: Pick<ThemePersistenceEnvironment, 'getStorage'>): string {
  try {
    return getStorage().getItem(storageKey) ?? ''
  } catch {
    // Storage can be disabled; the page address still carries the theme.
    return ''
  }
}

/**
 * Write edits to the address and storage. Writes wait for a pause because browsers limit how often
 * a page may replace its address, and dragging a colour or slider sends many changes per second.
 */
export class ThemePersistence {
  private readonly env: ThemePersistenceEnvironment
  private readonly delay: number
  private ownHash: string
  private pending: string | undefined
  private timer: ReturnType<typeof setTimeout> | undefined

  constructor(env: ThemePersistenceEnvironment, delay = 250) {
    this.env = env
    this.delay = delay
    this.ownHash = env.location.hash
  }

  save(encoded: string): void {
    this.pending = encoded
    clearTimeout(this.timer)
    this.timer = setTimeout(() => this.flush(), this.delay)
  }

  /** Write a waiting edit now. Call it before leaving the page. */
  flush(): void {
    clearTimeout(this.timer)
    const encoded = this.pending
    if (encoded === undefined) return
    this.pending = undefined
    this.writeAddress(themeHash(encoded))
    try {
      const storage = this.env.getStorage()
      if (encoded) storage.setItem(storageKey, encoded)
      else storage.removeItem(storageKey)
    } catch {
      // Editing never depends on storage being available.
    }
  }

  private writeAddress(hash: string): void {
    const { location, history } = this.env
    // After navigation the address belongs to another page.
    if (location.hash !== this.ownHash) return
    try {
      history.replaceState(history.state, '', hash)
      this.ownHash = location.hash
    } catch {
      // Browsers can refuse frequent or opaque-origin address changes; storage still has the theme.
    }
  }
}
