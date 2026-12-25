/**
 * Official Ukrainian-to-Latin transliteration according to Cabinet of Ministers of Ukraine
 * Resolution No. 55 of 27 January 2010 ("Про впорядкування транслітерації українського алфавіту латиницею").
 */

const initialMap: Readonly<Record<string, string>> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'h',
  ґ: 'g',
  д: 'd',
  е: 'e',
  є: 'ye',
  ж: 'zh',
  з: 'z',
  и: 'y',
  і: 'i',
  ї: 'yi',
  й: 'y',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'kh',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'shch',
  ь: '',
  ю: 'yu',
  я: 'ya',
}

const medialMap: Readonly<Record<string, string>> = {
  ...initialMap,
  є: 'ie',
  ї: 'i',
  й: 'i',
  ю: 'iu',
  я: 'ia',
}

/** Stress marks, soft hyphens and zero-width characters inside a word. They have no Latin spelling and do not end the word. */
const marksInsideWords = /([а-щьюяєіїґ][\u0306\u0308]?)[\u0300\u0301\u00ad\u200b-\u200d\u2060]+/giu

const apostropheChars = new Set(["'", '’', '‘', 'ʼ', 'ʹ', '`', '´', '＇', '′'])

function isUkrainianLetter(ch: string | undefined): boolean {
  if (!ch) return false
  return ch.toLocaleLowerCase('uk') in initialMap
}

function isUpperUkrainian(ch: string | undefined): boolean {
  if (!ch) return false
  const lower = ch.toLocaleLowerCase('uk')
  return lower in initialMap && ch !== lower
}

function isLowerUkrainian(ch: string | undefined): boolean {
  if (!ch) return false
  const lower = ch.toLocaleLowerCase('uk')
  return lower in initialMap && ch === lower
}

/** Looks ahead/behind past apostrophes and soft signs to decide whether an uppercase letter is part of an ALL-CAPS word. */
function isAllCapsContext(chars: readonly string[], index: number, span: number): boolean {
  for (let next = index + span; next < chars.length; next++) {
    const ch = chars[next]!
    if (apostropheChars.has(ch) || ch === 'ь' || ch === 'Ь') continue
    if (isUkrainianLetter(ch)) return isUpperUkrainian(ch)
    break
  }
  for (let prev = index - 1; prev >= 0; prev--) {
    const ch = chars[prev]!
    if (apostropheChars.has(ch) || ch === 'ь' || ch === 'Ь') continue
    if (isUkrainianLetter(ch)) return isUpperUkrainian(ch)
    break
  }
  return false
}

function applyCase(latin: string, uppercase: boolean, allCaps: boolean): string {
  if (!latin || !uppercase) return latin
  if (allCaps) return latin.toUpperCase()
  return latin[0]!.toUpperCase() + latin.slice(1)
}

/**
 * Transliterates Ukrainian text and personal/place names to Latin using
 * Cabinet of Ministers of Ukraine Resolution No. 55 (27 January 2010).
 *
 * Rules applied:
 * - Position-dependent letters at word start vs inside a word (`Є`/`є` → `Ye`/`ie`, `Ї`/`ї` → `Yi`/`i`,
 *   `Й`/`й` → `Y`/`i`, `Ю`/`ю` → `Yu`/`iu`, `Я`/`я` → `Ya`/`ia`).
 * - Digraph `зг` → `zgh` (distinguished from `ж` → `zh`).
 * - Soft sign (`ь`) and Ukrainian apostrophes (`'`, `’`, `ʼ`, etc.) are omitted without starting a new word.
 * - Stress marks and invisible characters after a Ukrainian letter are dropped without starting a new word.
 * - Non-Ukrainian characters (Latin, digits, hyphens, spaces, punctuation) are preserved.
 */
export function transliterateUkrainian(text: string): string {
  if (!text) return ''
  const chars = [...text.replace(marksInsideWords, '$1').normalize('NFC')]
  let result = ''
  let atWordStart = true

  for (let index = 0; index < chars.length; index++) {
    const ch = chars[index]!

    // Modifier-letter apostrophe (U+02BC) or any apostrophe inside a Ukrainian word is omitted without resetting word start.
    if (apostropheChars.has(ch)) {
      const next = chars[index + 1]
      if (ch === 'ʼ' || (!atWordStart && isUkrainianLetter(next))) {
        continue
      }
      result += ch
      atWordStart = true
      continue
    }

    const lower = ch.toLocaleLowerCase('uk')
    if (!(lower in initialMap)) {
      result += ch
      atWordStart = true
      continue
    }

    const upper = isUpperUkrainian(ch)

    // Official "зг" -> "zgh" rule.
    const next = chars[index + 1]
    if (lower === 'з' && next !== undefined && next.toLocaleLowerCase('uk') === 'г') {
      const nextUpper = isUpperUkrainian(next)
      if (upper && nextUpper) {
        const allCaps = isAllCapsContext(chars, index, 2) || !isLowerUkrainian(chars[index + 2])
        result += allCaps ? 'ZGH' : 'ZGh'
      } else if (upper) {
        result += 'Zgh'
      } else if (nextUpper) {
        result += 'zGh'
      } else {
        result += 'zgh'
      }
      atWordStart = false
      index++
      continue
    }

    const mapped = (atWordStart ? initialMap : medialMap)[lower]!
    if (mapped) {
      const allCaps = upper && isAllCapsContext(chars, index, 1)
      result += applyCase(mapped, upper, allCaps)
    }
    atWordStart = false
  }

  return result
}
