import { describe, expect, it } from 'vitest'
import { pseudolocalize, pseudolocalizeMessages } from '../pseudo-locale.js'

describe('pseudolocalize', () => {
  it('stretches words into very long accented words wrapped in boundary brackets', () => {
    const short = pseudolocalize('Save')
    expect(short.startsWith('⟪')).toBe(true)
    expect(short.endsWith('⟫')).toBe(true)
    // Minimum 14-char word plus 2 brackets
    expect(short.length).toBeGreaterThanOrEqual(16)
    expect(short).not.toBe('⟪Save⟫')

    const phrase = pseudolocalize('Previous slide')
    const words = phrase.slice(1, -1).split(' ')
    expect(words).toHaveLength(2)
    expect(words[0]!.length).toBeGreaterThanOrEqual(16)
    expect(words[1]!.length).toBeGreaterThanOrEqual(14)
  })

  it('preserves interpolation placeholders verbatim and stays deterministic', () => {
    const first = pseudolocalize('Showing {shown} of {total} props')
    const second = pseudolocalize('Showing {shown} of {total} props')
    expect(first).toBe(second)
    expect(first).toContain('{shown}')
    expect(first).toContain('{total}')
  })

  it('supports disabling accents or brackets and leaves empty/whitespace strings untouched', () => {
    expect(pseudolocalize('')).toBe('')
    expect(pseudolocalize('   ')).toBe('   ')
    const plain = pseudolocalize('Next', { accents: false, brackets: false, minWordLength: 18 })
    expect(plain).toMatch(/^[a-zA-Z]+$/)
    expect(plain.length).toBe(18)
  })

  it('transforms nested message objects and formatter functions without mutating the source', () => {
    const source = {
      title: 'Search',
      nested: {
        empty: 'No items',
        matches: (count: number) => `${count} matches`,
      },
    }
    const pseudo = pseudolocalizeMessages(source)
    expect(source.title).toBe('Search')
    expect(pseudo.title.startsWith('⟪')).toBe(true)
    expect(pseudo.nested.empty.length).toBeGreaterThan(16)
    expect(pseudo.nested.matches(3)).toContain('3')
    expect(pseudo.nested.matches(3).startsWith('⟪')).toBe(true)
  })
})

it('reaches lists of texts and leaves other objects alone', () => {
  const date = new Date(0)
  const source = { steps: ['Pay', 'Send'], since: date, limit: 3 }
  const pseudo = pseudolocalizeMessages(source)
  expect(pseudo.steps).toEqual([pseudolocalize('Pay'), pseudolocalize('Send')])
  expect(pseudo.since).toBe(date)
  expect(pseudo.limit).toBe(3)
})
