/** Letters that Unicode decomposes into a base plus a mark, but that are separate letters in Ukrainian. */
const marksOutsideLetters = /(и\u0306|і\u0308)|(?![\0-\x7f])\p{Diacritic}/gu
const apostrophes = /['’‘ʼʹ`´＇]/g
const ascii = /^[\0-\x7f]*$/

/**
 * Text form used to compare a query with a label. Ignores case, accents, stress marks and apostrophes,
 * and lets "г" find "ґ". Keeps "й" and "ї" apart from "и" and "і", in composed or decomposed input.
 * Vowel signs of other scripts stay, and so do decomposed Hangul syllables, which match while being typed.
 */
export function foldSearchText(value: string, locale?: string): string {
  const text = value.toLocaleLowerCase(locale).replace(apostrophes, '')
  if (ascii.test(text)) return text
  return text.normalize('NFD')
    .replace(marksOutsideLetters, (_match, letter?: string) => letter?.normalize('NFC') ?? '')
    .replaceAll('ґ', 'г')
}

/** Where the text matches a query by the rules of `foldSearchText`, as start and end positions in the text itself. */
export function findSearchText(text: string, query: string): [start: number, end: number][] {
  const needle = foldSearchText(query)
  if (!needle) return []
  let folded = ''
  /** For each folded character, the position of its letter in the text. */
  const starts: number[] = []
  const ends: number[] = []
  if (ascii.test(text) && text.search(apostrophes) === -1) {
    folded = text.toLocaleLowerCase()
  } else {
    // A letter and its marks fold together, so the length of the text can change.
    for (const { 0: letter, index } of text.matchAll(/\P{M}\p{M}*|\p{M}+/gu)) {
      const part = foldSearchText(letter)
      folded += part
      for (let i = 0; i < part.length; i++) {
        starts.push(index)
        ends.push(index + letter.length)
      }
    }
  }
  const result: [number, number][] = []
  for (let at = folded.indexOf(needle); at !== -1; at = folded.indexOf(needle, at + needle.length)) {
    const last = at + needle.length - 1
    result.push([starts[at] ?? at, ends[last] ?? last + 1])
  }
  return result
}
