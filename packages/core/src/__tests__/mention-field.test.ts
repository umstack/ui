import { describe, expect, it, vi } from 'vitest'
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

  it.each([
    ['olena@taras', 'an email address'],
    ['first.last-@taras', 'an email address'],
    ['лист мар_@taras', 'a word'],
    ['https://example.com/@taras', 'a link'],
  ])('takes %s for %s, not for a mention', text => {
    expect(findActiveMention(text, text.length)).toBeUndefined()
    expect(extractMentions(text, team)).toEqual([])
  })

  it('finds mentions after any other punctuation, and only whole handles', () => {
    const handles = (text: string, items = team) => extractMentions(text, items).map(mention => text.slice(mention.start, mention.end))
    expect(handles('Привіт,@taras… «@ihor» 👋@olena.koval! (@taras)')).toEqual(['@taras', '@ihor', '@olena.koval', '@taras'])
    expect(handles("@taras's plan")).toEqual(['@taras'])
    expect(handles('@taras.shevchenko @taras-old @taras2 @tarasа')).toEqual([])
    const maria = [{ value: '1', label: "Мар'яна", handle: "мар'яна" }, { value: '2', label: 'Мар', handle: 'мар' }]
    expect(extractMentions('@Мар’яна, @мар', maria).map(mention => mention.value)).toEqual(['1', '2'])
  })

  it('stays fast on a long text full of triggers', () => {
    const people = Array.from({ length: 300 }, (_, index) => ({ value: `person-${index}`, label: `Person ${index}` }))
    const slice = vi.spyOn(String.prototype, 'slice')
    extractMentions('@ '.repeat(2000), people)
    const read = slice.mock.results.reduce((sum, result) => sum + String(result.value).length, 0)
    slice.mockRestore()
    expect(read).toBeLessThan(200_000)
  })

  it('finds a person by a query from the other keyboard layout and with another apostrophe', () => {
    const people = [...team, { value: 'maria', label: "Мар'яна Лис", handle: 'maria' }]
    expect(filterMentionItems(people, 'nfhfc', 'uk').map(item => item.value)).toEqual(['taras'])
    expect(filterMentionItems(people, 'мар’я', 'uk').map(item => item.value)).toEqual(['maria'])
  })

  it('adds a space only where the text needs one', () => {
    const insert = (before: string, after: string) => {
      const text = before + after
      return insertMention(text, findActiveMention(text, before.length)!, team[1]!).text
    }
    expect(insert('«@t', '»')).toBe('«@taras»')
    expect(insert('@t', '… далі')).toBe('@taras… далі')
    expect(insert('@t', '(заступник)')).toBe('@taras (заступник)')
    expect(insert('@t', '@olena')).toBe('@taras @olena')
  })

  it('closes after a name with spaces, so that the rest of the sentence is not a search', () => {
    const people = [{ value: '1', label: 'Олена Коваль', handle: 'Олена Коваль' }]
    const state = new MentionFieldState('mf', { items: people, allowSpaces: true })
    state.input('@олена к', 8)
    expect(state.view.entries).toHaveLength(1)
    const { text, caret } = state.select()!
    state.input(`${text}п`, caret + 1)
    expect(state.open).toBe(false)
    expect(state.view.mentions).toHaveLength(1)
    state.input('@olena is here', 14)
    expect(state.open).toBe(false)
  })

  it('offers people and topics after their own trigger', () => {
    const items = [{ value: 'u1', label: 'Olena', trigger: '@' }, { value: 't1', label: 'Exams', handle: 'exams', trigger: '#' }]
    const state = new MentionFieldState('mf', { items, triggers: ['@', '#'] })
    state.input('#', 1)
    expect(state.view.entries.map(entry => entry.handleText)).toEqual(['#exams'])
    expect(extractMentions('#exams @exams', items, ['@', '#']).map(mention => mention.start)).toEqual([0])
  })

  it('opens nothing for pasted text or for a caret inside a finished mention', () => {
    const state = new MentionFieldState('mf', { items: team, defaultValue: 'Hi @taras' })
    state.updateCaret('Hi @taras', 9, 'move')
    expect(state.open).toBe(false)
    state.input('Hi @ta', 6, 'paste')
    expect(state.open).toBe(false)
    state.input('Hi @tar', 7)
    expect(state.open).toBe(true)
  })

  it('reads a stored text with Windows line breaks as the textarea does', () => {
    const state = new MentionFieldState('mf', { items: team, defaultValue: 'Hi\r\n@taras' })
    expect(state.view).toMatchObject({ value: 'Hi\n@taras', mentions: [{ start: 3, end: 9 }] })
  })

  it('shows only the answer to the last query, and keeps chosen people without the list', () => {
    const loadItems = async () => []
    const state = new MentionFieldState('mf', { loadItems })
    state.input('@', 1)
    const first = state.request!
    state.input('@t', 2)
    const second = state.request!
    expect([first, second]).toEqual([{ query: '', trigger: '@' }, { query: 't', trigger: '@' }])
    expect(state.view).toMatchObject({ open: true, expanded: false, message: 'Loading people…' })
    expect(state.finishLoad(second, [team[1]!])).toBe(true)
    expect(state.finishLoad(first, [team[0]!])).toBe(false)
    expect(state.view.entries.map(entry => entry.value)).toEqual(['taras'])
    // Until the next answer, the people that still match stay.
    state.input('@ta', 3)
    expect(state.view.entries.map(entry => entry.value)).toEqual(['taras'])
    state.finishLoad(state.request!, undefined)
    expect(state.view).toMatchObject({ entries: [], message: 'Could not load people. Type to try again.', status: 'Could not load people. Type to try again.' })
    state.input('@tar', 4)
    state.finishLoad(state.request!, [team[1]!])
    expect(state.select()!.mentions).toEqual([expect.objectContaining({ value: 'taras', start: 0, end: 6 })])
    expect(state.view.mentions).toHaveLength(1)
    expect(state.request).toBeUndefined()
  })
})
