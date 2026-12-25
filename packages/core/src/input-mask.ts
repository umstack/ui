export interface InputMaskSlot {
  /** Which single character the slot takes. */
  accept: RegExp | ((char: string) => boolean)
  /** Changes an accepted character, for example to upper case. A result longer than one character is ignored. */
  transform?: (char: string) => string
}

export interface InputMaskDefinition {
  /**
   * `#` is a digit, `@` a letter of any alphabet, and `*` either. Any other character is a
   * separator. Put a backslash before a slot character to show it as text.
   */
  pattern: string
  /** Extra slot characters, or replacements for the built-in ones. */
  slots?: Readonly<Record<string, InputMaskSlot | RegExp>>
  /** Fixed text in front of the pattern. Unlike separators, it is part of the raw value. */
  prefix?: string
  /** Marks a character that was deleted from the middle and cannot be closed up. Default `_`. */
  placeholderChar?: string
  /** Fills up a group when its separator is typed early: with `0`, typing `3.` gives `03`. */
  pad?: string
  /** On-screen keyboard. Default `numeric` when every slot is `#`, otherwise `text`. */
  inputMode?: 'numeric' | 'text' | 'decimal' | 'tel'
  /**
   * Rewrites pasted, autofilled, and owner-supplied text before it is masked. Return
   * `undefined` to leave the text alone, or an empty string to refuse it.
   */
  parse?: (text: string) => string | undefined
}

export interface InputMaskValue {
  /** Raw value: the filled slots, with the prefix and without separators. Empty when no slot is filled. */
  value: string
  /** The text shown in the field. */
  masked: string
  /** Every slot is filled. This says nothing about whether the value exists or its check digit is right. */
  complete: boolean
}

const datePart = (part: string) => part.padStart(2, '0')

/** Ready-made masks. Each can be passed by name. */
export const inputMaskPresets = {
  /** ЄДРПОУ, the code of a Ukrainian organization: 8 digits. */
  edrpou: { pattern: '########' },
  /** РНОКПП, the tax number of a person in Ukraine: 10 digits. */
  rnokpp: { pattern: '##########' },
  /** Ukrainian IBAN: `UA`, 8 digits, then a 19-character account. The raw value has `UA` and no spaces. */
  iban: {
    pattern: '## #### ##XX XXXX XXXX XXXX XXXX X',
    prefix: 'UA',
    slots: { X: { accept: /[0-9A-Z]/i, transform: char => char.toUpperCase() } },
    // Without this, the digits of a foreign IBAN would silently turn into a Ukrainian one.
    parse: text => /^\s*(?:IBAN\W*)?(?!UA)[A-Z]{2}\s*\d\s*\d(?:\s*[A-Z\d]){11}/i.test(text) ? '' : undefined,
  },
  /** Day, month, year. Also reads `2024-03-12`, which browsers use to autofill `bday`, and `1.3.2024`. */
  date: {
    pattern: '##.##.####',
    pad: '0',
    parse: text => {
      const iso = /^\s*(\d{4})-(\d{1,2})-(\d{1,2})(?!\d)/.exec(text)
      if (iso) return `${datePart(iso[3]!)}.${datePart(iso[2]!)}.${iso[1]}`
      const local = /^\s*(\d{1,2})\s*[./-]\s*(\d{1,2})\s*[./-]\s*(\d{4})(?!\d)/.exec(text)
      return local ? `${datePart(local[1]!)}.${datePart(local[2]!)}.${local[3]}` : undefined
    },
  },
} satisfies Record<string, InputMaskDefinition>

export type InputMaskPreset = keyof typeof inputMaskPresets
/** A preset name, a pattern, or a full definition. */
export type InputMaskSource = InputMaskPreset | (string & {}) | InputMaskDefinition

/** `null` is a gap: an empty slot with a filled one after it. */
type Cells = readonly (string | null)[]

export interface InputMaskEdit {
  cells: Cells
  caret: number
  /** Nothing in the inserted text fits, so the field should stay as it was. */
  rejected?: boolean
}

const builtInSlots: Readonly<Record<string, InputMaskSlot>> = {
  '#': { accept: /[0-9]/ },
  '@': { accept: /\p{L}/u },
  '*': { accept: /[0-9]|\p{L}/u },
}
const isSpace = (char: string) => /\s/.test(char)
const isWord = (char: string) => /[\p{L}\p{N}]/u.test(char)
const sameChar = (a: string | undefined, b: string) => a?.toUpperCase() === b.toUpperCase()

/** Pure mask rules: how text maps to slots, and what an edit does to them. No DOM. */
export class InputMask {
  readonly definition: InputMaskDefinition
  readonly inputMode: NonNullable<InputMaskDefinition['inputMode']>
  private readonly slots: InputMaskSlot[] = []
  /** Separator text in front of each slot, and after the last one. */
  private readonly separators: string[] = ['']
  private readonly prefix: string
  private readonly gap: string

  constructor(source: InputMaskSource) {
    this.definition = typeof source !== 'string'
      ? source
      : Object.hasOwn(inputMaskPresets, source) ? inputMaskPresets[source as InputMaskPreset] : { pattern: source }
    const { pattern, slots, prefix = '', placeholderChar = '_', inputMode } = this.definition
    this.prefix = prefix
    this.gap = placeholderChar
    let digitsOnly = true
    let escaped = false
    for (const char of pattern) {
      const custom = slots && Object.hasOwn(slots, char) ? slots[char] : undefined
      const slot = escaped ? undefined : custom ?? (Object.hasOwn(builtInSlots, char) ? builtInSlots[char] : undefined)
      if (slot) {
        this.slots.push(slot instanceof RegExp ? { accept: slot } : slot)
        this.separators.push('')
        digitsOnly &&= char === '#' && !custom
      } else if (char === '\\' && !escaped) {
        escaped = true
        continue
      } else this.separators[this.separators.length - 1] += char
      escaped = false
    }
    this.inputMode = inputMode ?? (digitsOnly ? 'numeric' : 'text')
  }

  /** Reads a raw or already formatted value. Characters that do not fit are dropped. */
  cells(text: string): Cells {
    const source = this.definition.parse?.(text) ?? text
    return trim(this.read(source.startsWith(this.prefix) ? source.slice(this.prefix.length) : source, 0, true).cells)
  }

  describe(cells: Cells): InputMaskValue {
    return {
      value: cells.length ? this.prefix + cells.map(cell => cell ?? this.gap).join('') : '',
      masked: this.layout(cells).text,
      complete: this.isComplete(cells),
    }
  }

  format(text: string): InputMaskValue {
    return this.describe(this.cells(text))
  }

  /**
   * Replaces the displayed range `start`–`end` with `insert`. `backward` says which neighbour goes
   * when the range holds only separators, as with Backspace right after a dot.
   */
  edit(cells: Cells, start: number, end: number, insert: string, backward?: boolean): InputMaskEdit {
    const { starts, ends } = this.layout(cells)
    let from = ends.filter(position => position <= start).length
    let to = Math.max(from, starts.filter(position => position < end).length)

    if (!insert) {
      if (from === to && end > start && backward !== undefined) {
        if (backward) from = Math.max(0, from - 1)
        else to = Math.min(cells.length, to + 1)
      }
      const next = this.close(cells.slice(0, from), cells.slice(to), to)
      // Deleting a gap leaves it in place, so step over it or Delete would never get past.
      const stuck = backward === false && cells[from] === null && next[from] === null
      return { cells: next, caret: this.caretBefore(next, stuck ? from + 1 : from) }
    }

    const padded = start === end && from === cells.length ? this.padGroup(cells, insert) : undefined
    if (padded) return { cells: padded, caret: this.layout(padded).text.length }

    const read = this.read(insert, from)
    const head = cells.slice(0, from)
    const tail = cells.slice(to)
    // Like `maxlength`: take as much as fits and never push existing characters out.
    for (let count = read.cells.length; count > 0; count--) {
      const added = [...head, ...read.cells.slice(0, count)]
      const next = added.length <= to ? this.close(added, tail, to) : this.push(added, tail, added.length - to)
      if (next) {
        return { cells: next, caret: this.isComplete(next) && added.length === next.length
          ? this.layout(next).text.length
          : this.layout(next).ends[added.length - 1]! }
      }
    }
    // Typing the separator that is already there moves past it.
    if (read.separatorOnly && start === end) return { cells, caret: this.caretBefore(cells, from) }
    return { cells, caret: start, rejected: true }
  }

  /** Same slots and separators, so cells of one mask are valid in the other. */
  matches(other: InputMask) {
    return this.definition.pattern === other.definition.pattern && this.prefix === other.prefix && this.gap === other.gap
  }

  private isComplete(cells: Cells) {
    return this.slots.length > 0 && cells.length === this.slots.length && !cells.includes(null)
  }

  private layout(cells: Cells) {
    const starts: number[] = []
    const ends: number[] = []
    let text = cells.length ? this.prefix : ''
    cells.forEach((cell, index) => {
      text += this.separators[index]
      starts.push(text.length)
      text += cell ?? this.gap
      ends.push(text.length)
    })
    if (this.isComplete(cells)) text += this.separators[cells.length]
    return { text, starts, ends }
  }

  private caretBefore(cells: Cells, slot: number) {
    const { text, starts } = this.layout(cells)
    return starts[slot] ?? text.length
  }

  private take(slot: number, char: string): string | undefined {
    const rule = this.slots[slot]
    if (!rule) return
    // `search` ignores the `lastIndex` that a global expression would carry between characters.
    if (!(typeof rule.accept === 'function' ? rule.accept(char) : char.search(rule.accept) >= 0)) return
    const changed = rule.transform?.(char) ?? char
    return [...changed].length === 1 ? changed : char
  }

  private fits(cells: Cells) {
    return cells.length <= this.slots.length
      && cells.every((cell, index) => cell === null || this.take(index, cell) !== undefined)
  }

  /** Moves the tail left to close a deletion. When its characters do not fit there, leaves gaps instead. */
  private close(head: Cells, tail: Cells, tailStart: number): Cells {
    const joined = [...head, ...tail]
    if (this.fits(joined)) return trim(joined)
    return trim([...head, ...Array<null>(tailStart - head.length).fill(null), ...tail])
  }

  /** Moves the tail right by `distance`, using up gaps first. */
  private push(head: Cells, tail: Cells, distance: number): Cells | undefined {
    let spare = distance
    const joined = [...head, ...tail.filter(cell => cell !== null || spare-- <= 0)]
    return this.fits(joined) ? trim(joined) : undefined
  }

  private padGroup(cells: Cells, insert: string): Cells | undefined {
    const { pad } = this.definition
    const next = this.separators.findIndex((separator, index) => index > cells.length && separator)
    if (!pad || next < 0 || !this.separators[next]!.trim().startsWith(insert)) return
    let first = cells.length
    while (first > 0 && !this.separators[first]) first--
    if (first === cells.length) return
    const padded = [...cells.slice(0, first), ...Array<string>(next - cells.length).fill(pad), ...cells.slice(first)]
    return this.fits(padded) ? padded : undefined
  }

  private read(text: string, from: number, gaps = false): { cells: (string | null)[]; separatorOnly: boolean } {
    // Composed form, so that a letter such as й or ї is one character even when copied from a file name.
    let rest = [...text.normalize('NFC')]
    const cells: (string | null)[] = []
    let separatorOnly = false
    let slot = from
    let entered = -1
    while (rest.length && slot < this.slots.length) {
      if (entered !== slot) {
        entered = slot
        const skip = this.separatorLength(rest, slot)
        rest = rest.slice(skip)
        separatorOnly ||= skip > 0 && !rest.length
        if (!rest.length) break
      }
      const char = rest.shift()!
      const taken = this.take(slot, char)
      if (taken !== undefined) cells.push(taken)
      else if (gaps && char === this.gap) cells.push(null)
      else continue
      slot++
    }
    return { cells, separatorOnly: separatorOnly && !cells.length }
  }

  /** How much of `text` repeats the fixed text in front of `slot`, such as `+38 (` in a pasted phone number. */
  private separatorLength(text: readonly string[], slot: number): number {
    const fixed = [...(slot ? '' : this.prefix) + this.separators[slot]].filter(char => !isSpace(char))
    if (!fixed.length) return 0
    const match = (expected: readonly string[], ignore: (char: string) => boolean) => {
      let index = 0
      for (const char of expected) {
        while (index < text.length && ignore(text[index]!) && !sameChar(text[index], char)) index++
        if (!sameChar(text[index], char)) return 0
        index++
      }
      return index
    }
    const words = fixed.filter(isWord)
    // Digits of a prefix can also be the first digits of the value. They are the prefix only when
    // something proves it: its punctuation, or more characters than there are slots.
    const tooLong = text.filter(isWord).length > this.slots.length - slot
    const exact = match(fixed, isSpace)
    if (exact && (words.length < fixed.length || tooLong || this.take(slot, fixed[0]!) === undefined)) return exact
    const marked = !isWord(fixed[0]!) && text.find(char => !isSpace(char)) === fixed[0]
    return words.length && (tooLong || marked) ? match(words, char => !isWord(char)) : 0
  }
}

function trim(cells: Cells): Cells {
  let length = cells.length
  while (length > 0 && cells[length - 1] === null) length--
  return cells.slice(0, length)
}

/** The shown and the raw form of a value, for rendering outside a field or on the server. */
export function maskValue(mask: InputMaskSource, value: string): InputMaskValue {
  return new InputMask(mask).format(value)
}
