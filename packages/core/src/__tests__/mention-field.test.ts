import { describe, expect, it } from 'vitest'
import {
  extractMentions,
  filterMentionItems,
  findActiveMention,
  insertMention,
  MentionFieldState,
} from '../mention-field.js'
import type { MentionItem } from '../mention-field.js'

const team: MentionItem[] = [
  { value: 'olena', label: 'Олена Коваль', handle: 'olena.koval', description: 'Lead teacher', keywords: ['math'] },
  { value: 'taras', label: 'Тарас Шевченко', handle: 'taras', description: 'Reviewer' },
  { value: 'ihor', label: 'Ігор Ґудзь', handle: 'ihor', description: 'Mentor' },
  { value: 'disabled-user', label: 'Archived User', handle: 'archived', disabled: true },
]

describe('mention-field core', () => {
  it('detects active triggers at start, after whitespace/punctuation, and ignores emails', () => {
    expect(findActiveMention('@ole', 4)).toEqual({ trigger: '@', query: 'ole', start: 0, end: 4 })
    expect(findActiveMention('Hi (@tar', 8)).toEqual({ trigger: '@', query: 'tar', start: 4, end: 8 })
    expect(findActiveMention('mail@olena', 10)).toBeUndefined()
    expect(findActiveMention('@olena next', 11)).toBeUndefined()
    expect(findActiveMention('Topic #alg', 10, ['@', '#'])).toEqual({ trigger: '#', query: 'alg', start: 6, end: 10 })
  })

  it('inserts a mention with spacing, returns new caret, and extracts structured mentions', () => {
    const active = findActiveMention('Hello @ole', 10)!
    const inserted = insertMention('Hello @ole', active, team[0]!)
    expect(inserted.text).toBe('Hello @olena.koval ')
    expect(inserted.caret).toBe(19)

    // Does not double-insert space when punctuation follows.
    const beforeComma = findActiveMention('Hi @tar, welcome', 7)!
    const insertedComma = insertMention('Hi @tar, welcome', beforeComma, team[1]!)
    expect(insertedComma.text).toBe('Hi @taras, welcome')

    const extracted = extractMentions('Ping @olena.koval and @taras (not email@taras).', team)
    expect(extracted.map(m => ({ value: m.value, handle: m.handle }))).toEqual([
      { value: 'olena', handle: 'olena.koval' },
      { value: 'taras', handle: 'taras' },
    ])
  })

  it('filters Ukrainian names with ґ/г folding and skips disabled items during keyboard navigation', () => {
    expect(filterMentionItems(team, 'гудзь', 'uk').map(i => i.value)).toEqual(['ihor'])

    const state = new MentionFieldState('mf', { items: team, locale: 'uk' })
    state.input('@', 1)
    expect(state.open).toBe(true)
    expect(state.view.entries.map(e => e.value)).toEqual(['olena', 'taras', 'ihor', 'disabled-user'])
    expect(state.view.activeId).toBe('mf-opt-0')

    state.move(Number.POSITIVE_INFINITY)
    // Last enabled item is ihor (index 2), skipping disabled-user.
    expect(state.view.activeId).toBe('mf-opt-2')

    const selected = state.select()
    expect(selected?.text).toBe('@ihor ')
    expect(state.open).toBe(false)
    expect(state.view.mentions).toHaveLength(1)
  })

  it('supports Escape dismissal until caret moves and validates required empty values', () => {
    const state = new MentionFieldState('mf2', { items: team, required: true })
    state.input('@o', 2)
    expect(state.open).toBe(true)
    state.dismiss()
    expect(state.open).toBe(false)
    // Typing more into the dismissed mention keeps it closed.
    state.input('@ol', 3)
    expect(state.open).toBe(false)

    state.reset()
    state.showValidation()
    expect(state.view.error).toBe('Enter a message.')
  })

  it('caps large suggestion lists cleanly', () => {
    const many: MentionItem[] = Array.from({ length: 500 }, (_, i) => ({ value: `u${i}`, label: `User ${i}` }))
    expect(filterMentionItems(many, '', 'en', 8)).toHaveLength(8)
    expect(filterMentionItems(many, 'User 499', 'en', 8).map(i => i.value)).toEqual(['u499'])
  })
})
