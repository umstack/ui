import { normalizeApostrophes } from './search-text.js'

export interface CompareUkrainianOptions {
  /** Collation sensitivity passed to `Intl.Collator`. Defaults to `'variant'`. */
  sensitivity?: 'base' | 'accent' | 'case' | 'variant'
  /** Sorts embedded numbers by numeric value (`"2"` before `"10"`). Defaults to `true`. */
  numeric?: boolean
  /** Treats Ukrainian apostrophe variants (`'`, `’`, `ʼ`, etc.) as transparent in sorting. Defaults to `true`. */
  ignoreApostrophes?: boolean
}

/** Official 33-letter Ukrainian alphabet order (lowercase), used if ICU lacks Ukrainian tailoring. */
const ukrainianAlphabet = 'абвгґдеєжзиіїйклмнопрстуфхцчшщьюя'
const ukrainianRank = new Map<string, number>([...ukrainianAlphabet].map((letter, index) => [letter, index]))

const collatorCache = new Map<string, Intl.Collator>()
let hasNativeUkrainianOrder: boolean | undefined

function supportsNativeUkrainianOrder(): boolean {
  if (hasNativeUkrainianOrder !== undefined) return hasNativeUkrainianOrder
  try {
    const collator = new Intl.Collator('uk', { sensitivity: 'variant' })
    hasNativeUkrainianOrder =
      collator.compare('г', 'ґ') < 0 &&
      collator.compare('ґ', 'д') < 0 &&
      collator.compare('е', 'є') < 0 &&
      collator.compare('є', 'ж') < 0 &&
      collator.compare('и', 'і') < 0 &&
      collator.compare('і', 'ї') < 0 &&
      collator.compare('ї', 'й') < 0
  } catch {
    hasNativeUkrainianOrder = false
  }
  return hasNativeUkrainianOrder
}

function getUkrainianCollator(sensitivity: NonNullable<CompareUkrainianOptions['sensitivity']>, numeric: boolean): Intl.Collator {
  const key = `${sensitivity}|${numeric ? 1 : 0}`
  let collator = collatorCache.get(key)
  if (!collator) {
    collator = new Intl.Collator('uk', { usage: 'sort', sensitivity, numeric })
    collatorCache.set(key, collator)
  }
  return collator
}

function prepare(value: string, ignoreApostrophes: boolean): string {
  const composed = value.normalize('NFC')
  return ignoreApostrophes ? normalizeApostrophes(composed, '') : normalizeApostrophes(composed, "'")
}

/** Fallback comparator when a JS runtime lacks ICU `uk` collation data. */
function compareUkrainianFallback(a: string, b: string, sensitivity: NonNullable<CompareUkrainianOptions['sensitivity']>): number {
  const left = [...a]
  const right = [...b]
  const limit = Math.min(left.length, right.length)
  for (let index = 0; index < limit; index++) {
    const lc = left[index]!
    const rc = right[index]!
    const ll = lc.toLocaleLowerCase('uk')
    const rl = rc.toLocaleLowerCase('uk')
    const lr = ukrainianRank.get(ll)
    const rr = ukrainianRank.get(rl)
    if (lr !== undefined && rr !== undefined) {
      if (lr !== rr) return lr - rr
    } else if (ll !== rl) {
      return ll < rl ? -1 : 1
    }
  }
  if (left.length !== right.length) return left.length - right.length
  if (sensitivity === 'case' || sensitivity === 'variant') {
    for (let index = 0; index < limit; index++) {
      const lc = left[index]!
      const rc = right[index]!
      if (lc !== rc) {
        const lLower = lc === lc.toLocaleLowerCase('uk')
        const rLower = rc === rc.toLocaleLowerCase('uk')
        if (lLower !== rLower) return lLower ? -1 : 1
        return lc < rc ? -1 : 1
      }
    }
  }
  return 0
}

/**
 * Creates a reusable comparator that orders strings in official Ukrainian alphabetical order
 * (`А Б В Г Ґ Д Е Є Ж З И І Ї Й К Л М Н О П Р С Т У Ф Х Ц Ч Ш Щ Ь Ю Я`),
 * treating apostrophe variants (`'`, `’`, `ʼ`) consistently and handling decomposed Unicode.
 */
export function createUkrainianCollator(options: CompareUkrainianOptions = {}): (a: string, b: string) => number {
  const sensitivity = options.sensitivity ?? 'variant'
  const numeric = options.numeric ?? true
  const ignoreApostrophes = options.ignoreApostrophes ?? true
  if (supportsNativeUkrainianOrder()) {
    const collator = getUkrainianCollator(sensitivity, numeric)
    return (a: string, b: string) => collator.compare(prepare(a, ignoreApostrophes), prepare(b, ignoreApostrophes))
  }
  return (a: string, b: string) => compareUkrainianFallback(prepare(a, ignoreApostrophes), prepare(b, ignoreApostrophes), sensitivity)
}

/** Compares two strings in official Ukrainian alphabetical order (`Ґ`, `Є`, `І`, `Ї`). */
export function compareUkrainian(a: string, b: string, options?: CompareUkrainianOptions): number {
  return createUkrainianCollator(options)(a, b)
}

/**
 * Returns a new array sorted in official Ukrainian alphabetical order without mutating the input.
 * Accepts either strings or objects with a key selector.
 */
export function sortUkrainian(items: readonly string[], options?: CompareUkrainianOptions): string[]
export function sortUkrainian<T>(items: readonly T[], getText: (item: T) => string, options?: CompareUkrainianOptions): T[]
export function sortUkrainian<T>(
  items: readonly T[],
  getTextOrOptions?: ((item: T) => string) | CompareUkrainianOptions,
  maybeOptions?: CompareUkrainianOptions,
): T[] {
  const getText = typeof getTextOrOptions === 'function' ? getTextOrOptions : undefined
  const options = typeof getTextOrOptions === 'function' ? maybeOptions : getTextOrOptions
  const compare = createUkrainianCollator(options)
  return [...items].sort((a, b) => compare(getText ? getText(a) : String(a), getText ? getText(b) : String(b)))
}
