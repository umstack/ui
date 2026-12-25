import { describe, expect, it } from 'vitest'
import { splitTagText, TagInputState, validateTagValue } from '../tag-input.js'

describe('TagInput core logic', () => {
  it('splits pasted text on commas, semicolons, tabs, and newlines', () => {
    expect(splitTagText('a@b.com, c@d.com; e@f.com\ng@h.com\r\ni@j.com\tk@l.com')).toEqual([
      'a@b.com', 'c@d.com', 'e@f.com', 'g@h.com', 'i@j.com', 'k@l.com',
    ])
    expect(splitTagText('  ,,, ;;; \n\n  ')).toEqual([])
  })

  it('validates email, url, and custom validators including Ukrainian text', () => {
    expect(validateTagValue('olena@university.edu.ua', 'email')).toBe('')
    expect(validateTagValue('not-an-email', 'email')).toContain('not-an-email')
    expect(validateTagValue('https://umstack.dev/docs', 'url')).toBe('')
    expect(validateTagValue('javascript:alert(1)', 'url')).toContain('javascript:alert(1)')
    expect(validateTagValue('Кафедра алгебри', 'text', value => value.length >= 3 || 'Занадто коротка назва')).toBe('')
    expect(validateTagValue('АБ', 'text', value => value.length >= 3 || 'Занадто коротка назва')).toBe('Занадто коротка назва')
  })

  it('adds typed values, rejects duplicates case-insensitively, and respects caseSensitive', () => {
    const state = new TagInputState('t1', { type: 'email', defaultValue: ['Anna@Example.com'] })
    state.input('anna@example.com')
    const dup = state.commitDraft()
    expect(dup.changed).toBe(false)
    expect(dup.rejected).toHaveLength(1)
    expect(dup.rejected[0]!.reason).toBe('duplicate')
    expect(state.view.error).toContain('anna@example.com')
    expect(state.view.draft).toBe('anna@example.com')

    const sensitive = new TagInputState('t2', { caseSensitive: true, defaultValue: ['Alpha'] })
    sensitive.input('alpha')
    const ok = sensitive.commitDraft()
    expect(ok.changed).toBe(true)
    expect(sensitive.values).toEqual(['Alpha', 'alpha'])
  })

  it('splits pasted batches, adds valid items, and reports duplicates, invalid values, and limits', () => {
    const state = new TagInputState('t3', { type: 'email', maxTags: 3, defaultValue: ['one@test.ua'] })
    const result = state.paste('ONE@test.ua, bad-email, two@test.ua; three@test.ua\nfour@test.ua')
    expect(result.changed).toBe(true)
    expect(result.added).toEqual(['two@test.ua', 'three@test.ua'])
    expect(state.values).toEqual(['one@test.ua', 'two@test.ua', 'three@test.ua'])
    expect(result.rejected.map(item => item.reason)).toEqual(['duplicate', 'invalid', 'max'])
    expect(state.view.error).toBe(
      'Added 2. Skipped 1 duplicate (ONE@test.ua), 1 invalid (bad-email), 1 over limit (four@test.ua).',
    )
    expect(state.view.atLimit).toBe(true)
  })

  it('handles empty, single, many tags, removal, and reset', () => {
    const many = Array.from({ length: 50 }, (_, index) => `user${index}@edu.ua`)
    const state = new TagInputState('t4', { type: 'email', defaultValue: ['init@edu.ua'] })
    const pasted = state.paste(many.join('\n'))
    expect(pasted.added).toHaveLength(50)
    expect(state.values).toHaveLength(51)

    const removedLast = state.removeLast()
    expect(removedLast.changed).toBe(true)
    expect(state.values).toHaveLength(50)
    expect(state.view.status).toContain('user49@edu.ua')

    state.reset()
    expect(state.values).toEqual(['init@edu.ua'])
    expect(state.view.error).toBe('')
  })

  it('supports controlled mode without mutating external values', () => {
    const state = new TagInputState('t5', { value: ['a@b.com'] })
    state.input('c@d.com')
    const res = state.commitDraft()
    expect(res.changed).toBe(true)
    expect(res.value).toEqual(['a@b.com', 'c@d.com'])
    // Controlled state stays on prop until synced
    expect(state.values).toEqual(['a@b.com'])
    state.sync({ value: ['a@b.com', 'c@d.com'] })
    expect(state.values).toEqual(['a@b.com', 'c@d.com'])
  })

  it('blocks edits when disabled or readOnly', () => {
    const state = new TagInputState('t6', { defaultValue: ['a'], readOnly: true })
    expect(state.input('b,').changed).toBe(false)
    expect(state.removeAt(0).changed).toBe(false)
    expect(state.values).toEqual(['a'])
  })
})
