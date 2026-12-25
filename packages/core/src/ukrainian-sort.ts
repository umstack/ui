import { normalizeApostrophes } from './search-text.js'

export interface CompareUkrainianOptions {
  /** Collation sensitivity passed to `Intl.Collator`. Defaults to `'variant'`. */
  sensitivity?: 'base' | 'accent' | 'case' | 'variant'
  /** Sorts embedded numbers by numeric value (`"2"` before `"10"`). Defaults to `true`. */
  numeric?: boolean
  /** Treats Ukrainian apostrophe variants (`'`, `’`, `ʼ`, etc.) as transparent in sorting. Defaults to `true`. */
  ignoreApostrophes?: boolean
}

const collatorCache = new Map<string, Intl.Collator>()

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
  return normalizeApostrophes(value, ignoreApostrophes ? '' : "'")
}

/**
 * Creates a reusable comparator that orders strings in official Ukrainian alphabetical order
 * (`А Б В Г Ґ Д Е Є Ж З И І Ї Й К Л М Н О П Р С Т У Ф Х Ц Ч Ш Щ Ь Ю Я`),
 * and does not count apostrophes (`'`, `’`, `ʼ`), as in a dictionary. `Intl.Collator` knows the alphabet;
 * it would sort the apostrophe before every letter, and its variants apart.
 */
export function createUkrainianCollator(options: CompareUkrainianOptions = {}): (a: string, b: string) => number {
  const sensitivity = options.sensitivity ?? 'variant'
  const numeric = options.numeric ?? true
  const ignoreApostrophes = options.ignoreApostrophes ?? true
  const collator = getUkrainianCollator(sensitivity, numeric)
  return (a, b) => collator.compare(prepare(a, ignoreApostrophes), prepare(b, ignoreApostrophes))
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
