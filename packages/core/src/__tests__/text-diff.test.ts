// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { compareTexts, compareTextsInSteps, compareWords } from '../text-diff.js'
import type { ComparedTexts } from '../text-diff.js'

function compare(before: string, after: string): ComparedTexts {
  const diff = compareTexts(before, after)
  if (diff.status !== 'compared') throw new Error('Expected a comparison')
  return diff
}

/** Every line must appear once, in order, on its own side, and equal blocks must really be equal. */
function expectComplete(diff: ComparedTexts) {
  let old = 0, next = 0
  for (const block of diff.blocks) {
    if (block.kind === 'equal') {
      if (block.old !== old || block.new !== next) throw new Error('Equal block out of order')
      for (let index = 0; index < block.count; index++) {
        if (diff.oldLines[old++] !== diff.newLines[next++]) throw new Error('Unequal lines in an equal block')
      }
    } else {
      for (const pair of block.pairs) {
        if (pair.old !== undefined && pair.old !== old++) throw new Error('Old line out of order')
        if (pair.new !== undefined && pair.new !== next++) throw new Error('New line out of order')
      }
    }
  }
  expect([old, next]).toEqual([diff.oldLines.length, diff.newLines.length])
}

/** Repeatable pseudo-random numbers. */
function randomizer(seed: number) {
  return (limit: number) => {
    seed = seed + 0x6d2b79f5 | 0
    let value = Math.imul(seed ^ seed >>> 15, 1 | seed)
    value = value + Math.imul(value ^ value >>> 7, 61 | value) ^ value
    return ((value ^ value >>> 14) >>> 0) % limit
  }
}

const pairs = (diff: ComparedTexts) => diff.blocks.flatMap(block => block.kind === 'change' ? [block.pairs.map(pair => [pair.old, pair.new])] : [])
const marked = (before: string, after: string) => {
  const words = compareWords(before, after)
  const show = (side: 'old' | 'new') => words?.[side].map(part => part.changed ? `[${part.text}]` : part.text).join('')
  return words && [show('old'), show('new')]
}

describe('compareTexts', () => {
  it('counts changes and lines, and treats an empty text as no lines', () => {
    const diff = compare('a\nb\nc\nd', 'a\nx\nc\nd\ne')
    expect([diff.changes, diff.removed, diff.added]).toEqual([2, 1, 2])
    expect(pairs(diff)).toEqual([[[1, 1]], [[undefined, 4]]])
    expect(compare('', '').blocks).toEqual([])
    expect(pairs(compare('', 'a\nb'))).toEqual([[[undefined, 0], [undefined, 1]]])
    expect(pairs(compare('a', 'a\n'))).toEqual([[[undefined, 1]]])
  })

  it('ignores line endings and how a Ukrainian letter is encoded', () => {
    expect(compare('Київ\r\nйод\rїжак', 'Київ\nйод\nїжак'.normalize('NFD')).changes).toBe(0)
  })

  it('covers every line for random texts with few and many repeated lines', () => {
    const random = randomizer(344)
    for (let round = 0; round < 400; round++) {
      const kinds = 1 + random(12)
      const text = () => Array.from({ length: random(40) }, () => `line ${random(kinds)}`).join('\n')
      expectComplete(compare(text(), text()))
    }
  })

  it('finds the smallest change among repeated lines', () => {
    const diff = compare('a\nb\na\nb\na\nb', 'a\nb\na\na\nb')
    expect([diff.removed, diff.added]).toEqual([1, 0])
  })

  it('pairs versions of a line instead of lines at the same position', () => {
    expect(pairs(compare(
      'Заява подається до деканату.\nСтрок розгляду становить десять днів.',
      'Новий вступний абзац без спільних слів.\nЗаява подається до приймальні деканату.\nСтрок розгляду становить п’ять днів.',
    ))).toEqual([[[undefined, 0], [0, 1], [1, 2]]])
  })

  it('refuses only texts above the limit', () => {
    expect(compareTexts('abcd', 'abc', { maxLength: 3 })).toEqual({ status: 'too-long', limit: 3 })
    expect(compareTexts('abc', 'abd', { maxLength: 3 }).status).toBe('compared')
  })

  it('finishes hostile long texts in short steps', () => {
    const random = randomizer(7)
    const text = () => Array.from({ length: 60_000 }, () => random(3)).join('\n')
    const steps = compareTextsInSteps(text(), text())
    let count = 0
    for (;;) {
      const step = steps.next()
      count++
      if (!step.done) continue
      expectComplete(step.value as ComparedTexts)
      break
    }
    expect(count).toBeGreaterThan(400)
  })
})

describe('compareWords', () => {
  it('marks whole words, keeping Ukrainian apostrophes inside them', () => {
    expect(marked("Об'єкт має п’ять кімнат.", "Об'єкт має дев’ять кімнат.")).toEqual(["Об'єкт має [п’ять] кімнат.", "Об'єкт має [дев’ять] кімнат."])
    expect(marked('Студент здає іспит', 'Студент успішно здає іспит')).toEqual(['Студент здає іспит', 'Студент [успішно ]здає іспит'])
  })

  it('joins neighbouring changed words into one mark', () => {
    expect(marked('The final exam is on Monday', 'The oral test is on Monday')).toEqual(['The [final exam] is on Monday', 'The [oral test] is on Monday'])
  })

  it('shows a change that is only spaces', () => {
    expect(marked('one two', 'one  two')).toEqual(['one[ ]two', 'one[  ]two'])
  })

  it('never splits a combined letter or emoji', () => {
    expect(marked('Hi friend 👩‍🚀 ok', 'Hi friend 👩‍🏫 ok')).toEqual(['Hi friend [👩‍🚀] ok', 'Hi friend [👩‍🏫] ok'])
    expect(marked('flag of 🇺🇦 here', 'flag of 🇺🇸 here')).toEqual(['flag of [🇺🇦] here', 'flag of [🇺🇸] here'])
  })

  it('gives up on unrelated and very long lines', () => {
    expect(marked('Перший абзац', 'Something else')).toBeUndefined()
    expect(marked('a'.repeat(5_001), 'b')).toBeUndefined()
  })
})
