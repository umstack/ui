export interface PseudoLocaleOptions {
  /** Target word-length multiplier to stress-test layouts. Defaults to `2`. */
  expansion?: number
  /** Minimum length for stretched words so short labels like "Save" or "Next" expose tight layouts. Defaults to `14`. */
  minWordLength?: number
  /** Replace ASCII letters with accented lookalikes to test font metrics and line-height. Defaults to `true`. */
  accents?: boolean
  /** Markers placed around non-empty strings so clipped text is obvious. Set `false` to omit. Defaults to `['⟪', '⟫']`. */
  brackets?: readonly [open: string, close: string] | false
}

const accentMap: Readonly<Record<string, string>> = {
  a: 'ȧ', b: 'ƀ', c: 'ƈ', d: 'đ', e: 'ḗ', f: 'ƒ', g: 'ɠ', h: 'ħ', i: 'ī',
  j: 'ĵ', k: 'ķ', l: 'ŀ', m: 'ḿ', n: 'ň', o: 'ǿ', p: 'ƥ', q: 'ɋ', r: 'ř',
  s: 'ş', t: 'ŧ', u: 'ŭ', v: 'ṽ', w: 'ẃ', x: 'ẋ', y: 'ẏ', z: 'ž',
  A: 'Ȧ', B: 'Ɓ', C: 'Ƈ', D: 'Đ', E: 'Ḗ', F: 'Ƒ', G: 'Ɠ', H: 'Ħ', I: 'Ī',
  J: 'Ĵ', K: 'Ķ', L: 'Ŀ', M: 'Ḿ', N: 'Ň', O: 'Ǿ', P: 'Ƥ', Q: 'Ɋ', R: 'Ř',
  S: 'Ş', T: 'Ŧ', U: 'Ŭ', V: 'Ṽ', W: 'Ẃ', X: 'Ẋ', Y: 'Ẏ', Z: 'Ž',
}

const vowels = new Set(['a', 'e', 'i', 'o', 'u', 'y', 'A', 'E', 'I', 'O', 'U', 'Y'])
const plainTail = 'longwordextensioncompound'
const accentedTail = 'ŀǿňɠẃǿřđḗẋŧḗňşīǿňƈǿḿƥǿŭňđ'

/** Matches interpolation tokens like `{count}` or `{framework}` so placeholders survive untouched. */
const tokenPattern = /(\{[a-zA-Z0-9_.-]+\}|[a-zA-Z\u00C0-\u024F\u0400-\u04FF]+)/g

function stretchWord(word: string, expansion: number, minWordLength: number, accents: boolean): string {
  const target = Math.max(minWordLength, Math.ceil(word.length * expansion))
  let out = ''
  for (const ch of word) {
    const mapped = accents ? accentMap[ch] ?? ch : ch
    out += mapped
    if (vowels.has(ch) && out.length < target) out += mapped
  }
  const tail = accents ? accentedTail : plainTail
  let tailIndex = 0
  while (out.length < target) {
    out += tail[tailIndex % tail.length]!
    tailIndex++
  }
  return out
}

/**
 * Transforms UI text into a deterministic pseudo-locale with very long words, accented characters,
 * and boundary brackets (`⟪…⟫`) to expose clipped labels, overflowing flex/grid items, and broken layouts.
 * Interpolation tokens such as `{count}` are preserved verbatim.
 */
export function pseudolocalize(text: string, options: PseudoLocaleOptions = {}): string {
  if (!text || !text.trim()) return text
  const {
    expansion = 2,
    minWordLength = 14,
    accents = true,
    brackets = ['⟪', '⟫'],
  } = options

  const transformed = text.replace(tokenPattern, token => {
    if (token.startsWith('{') && token.endsWith('}')) return token
    return stretchWord(token, expansion, minWordLength, accents)
  })
  return brackets ? `${brackets[0]}${transformed}${brackets[1]}` : transformed
}

/**
 * Recursively transforms every string and wraps every string-returning formatter in a message object
 * so any component label table can be stress-tested with long words.
 */
export function pseudolocalizeMessages<T>(messages: T, options?: PseudoLocaleOptions): T {
  if (typeof messages === 'string') {
    return pseudolocalize(messages, options) as T
  }
  if (typeof messages === 'function') {
    const fn = messages as (...args: unknown[]) => unknown
    return ((...args: unknown[]) => {
      const value = fn(...args)
      return typeof value === 'string' ? pseudolocalize(value, options) : value
    }) as T
  }
  if (Array.isArray(messages)) {
    return messages.map(item => pseudolocalizeMessages(item, options)) as T
  }
  // Dates, maps and class instances are data, not message tables.
  if (messages && typeof messages === 'object' && Object.getPrototypeOf(messages) === Object.prototype) {
    const result: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(messages)) {
      result[key] = pseudolocalizeMessages(value, options)
    }
    return result as T
  }
  return messages
}
