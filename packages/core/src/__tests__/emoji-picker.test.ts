import { describe, expect, it } from 'vitest'
import {
  applySkinTone,
  defaultEmojiCatalog,
  emojiName,
  EmojiPickerState,
  emojiSkinTones,
  searchEmojis,
  stripSkinTone,
} from '../emoji-picker.js'

describe('emoji-picker core', () => {
  it('applies and strips skin tones on simple and ZWJ emojis while leaving non-human emojis unchanged', () => {
    const wave = defaultEmojiCatalog.find(e => e.emoji === '👋')!
    const dev = defaultEmojiCatalog.find(e => e.emoji === '🧑‍💻')!
    const heart = defaultEmojiCatalog.find(e => e.emoji === '❤️')!

    const mediumWave = applySkinTone(wave, '\u{1F3FD}')
    expect(mediumWave).toBe('👋🏽')
    expect(stripSkinTone(mediumWave)).toBe('👋')

    const darkDev = applySkinTone(dev, '\u{1F3FF}')
    expect(darkDev).toBe('🧑🏿‍💻')
    expect(stripSkinTone(darkDev)).toBe('🧑‍💻')

    expect(applySkinTone(heart, '\u{1F3FB}')).toBe('❤️')
  })

  it('searches across English and Ukrainian keywords using folded text', () => {
    expect(searchEmojis(defaultEmojiCatalog, 'серце', 'uk').some(e => e.emoji === '❤️')).toBe(true)
    expect(searchEmojis(defaultEmojiCatalog, 'україна', 'uk').some(e => e.emoji === '🇺🇦')).toBe(true)
    expect(searchEmojis(defaultEmojiCatalog, "комп'ютер", 'uk').some(e => e.emoji === '💻')).toBe(true)
    expect(searchEmojis(defaultEmojiCatalog, 'rocket', 'en').map(e => e.emoji)).toEqual(['🚀'])
    expect(searchEmojis(defaultEmojiCatalog, 'nonexistent-xyz', 'en')).toEqual([])
  })

  it('tracks recently used emojis with deduplication, maxRecent cap, and skin tone changes', () => {
    const state = new EmojiPickerState('ep', { maxRecent: 2 })
    expect(state.availableCategories[0]).toBe('smileys')

    state.select('😀')
    state.select('🚀')
    state.select('❤️')
    expect(state.recent).toEqual(['❤️', '🚀'])
    expect(state.availableCategories[0]).toBe('recent')

    // Re-selecting moves it to front without duplicating.
    state.select('🚀')
    expect(state.recent).toEqual(['🚀', '❤️'])

    expect(state.setSkinTone('\u{1F3FC}')).toBe(true)
    state.setCategory('gestures')
    expect(state.visibleEmojis().some(e => e.emoji === '👍🏼')).toBe(true)
  })

  it('handles controlled value, clear, reset, and required validation', () => {
    const controlled = new EmojiPickerState('ep-ctrl', { value: '🔥' })
    const res = controlled.select('🎉')
    expect(res.changed).toBe(true)
    expect(controlled.value).toBe('🔥')

    const required = new EmojiPickerState('ep-req', { required: true, clearable: true, defaultValue: '🎉' })
    expect(required.view.showClear).toBe(true)
    expect(required.clear()).toEqual({ changed: true, value: '' })
    required.showValidation()
    expect(required.view.error).toBe('Choose an emoji.')
    required.reset()
    expect(required.value).toBe('🎉')
    expect(required.view.error).toBe('')
  })

  it('has one name for every emoji in English and in Ukrainian', () => {
    for (const locale of ['en', 'uk-UA']) {
      const names = defaultEmojiCatalog.map(item => emojiName(item, locale))
      expect(new Set(names).size).toBe(defaultEmojiCatalog.length)
      expect(names.filter(name => /[а-яіїєґ]/i.test(name))).toHaveLength(locale === 'en' ? 0 : names.length)
    }
    expect(new Set(defaultEmojiCatalog.map(item => item.emoji)).size).toBe(defaultEmojiCatalog.length)
    // A language without names falls back to English.
    expect(emojiName(defaultEmojiCatalog[0]!, 'pl')).toBe('Grinning face')
  })

  it('makes one valid emoji of every skin tone', () => {
    const oneEmoji = new RegExp('^\\p{RGI_Emoji}$', 'v')
    const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' })
    const toned = defaultEmojiCatalog.filter(item => item.skinTone).flatMap(item => emojiSkinTones.map(tone => applySkinTone(item, tone)))
    expect(toned.filter(emoji => !oneEmoji.test(emoji) || [...segmenter.segment(emoji)].length !== 1)).toEqual([])
  })
})
