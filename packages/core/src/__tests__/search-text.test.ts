import { describe, expect, it } from 'vitest'
import { AutocompleteState, autocompleteContains } from '../autocomplete.js'
import { CommandPaletteState, commandMatches } from '../command-palette.js'
import { PhoneFieldState } from '../phone-field.js'
import {
  alternateSearchText,
  convertKeyboardLayout,
  foldSearchText,
  normalizeApostrophes,
  searchMatches,
} from '../search-text.js'
import { TransferListState } from '../transfer-list.js'
import { TreeSelectState } from '../tree-select.js'

describe('normalizeApostrophes', () => {
  it('maps straight, curly, modifier-letter, and prime apostrophes to one character', () => {
    const variants = [
      "Кам'янець",
      'Кам’янець',
      'Кам‘янець',
      'Камʼянець',
      'Камʹянець',
      'Кам`янець',
      'Кам´янець',
      'Кам＇янець',
      'Кам′янець',
    ]
    for (const variant of variants) {
      expect(normalizeApostrophes(variant)).toBe("Кам'янець")
      expect(normalizeApostrophes(variant, '’')).toBe('Кам’янець')
      expect(normalizeApostrophes(variant, '')).toBe('Камянець')
    }
  })

  it('leaves empty strings and text without apostrophes unchanged', () => {
    expect(normalizeApostrophes('')).toBe('')
    expect(normalizeApostrophes('Київ')).toBe('Київ')
  })
})

describe('foldSearchText', () => {
  it('treats all apostrophe variants and omitted apostrophes identically in search', () => {
    const expected = foldSearchText("Кам'янець-Подільський", 'uk')
    expect(foldSearchText('Кам’янець-Подільський', 'uk')).toBe(expected)
    expect(foldSearchText('Камʼянець-Подільський', 'uk')).toBe(expected)
    expect(foldSearchText('Камянець-Подільський', 'uk')).toBe(expected)
    expect(foldSearchText('П’ятниця', 'uk')).toBe(foldSearchText("п'ятниця", 'uk'))
    expect(foldSearchText('Пʼятниця', 'uk')).toBe(foldSearchText('пятниця', 'uk'))
  })

  it('keeps Ukrainian й and ї distinct from и and і while folding accents and ґ', () => {
    expect(foldSearchText('Київ', 'uk')).toBe('київ')
    expect(foldSearchText('Киі\u0308в', 'uk')).toBe('київ')
    expect(foldSearchText('Киів', 'uk')).not.toBe(foldSearchText('Київ', 'uk'))
    expect(foldSearchText('Край', 'uk')).not.toBe(foldSearchText('Краи', 'uk'))
    expect(foldSearchText('Ґалаґан', 'uk')).toBe('галаган')
    expect(foldSearchText('Café')).toBe('cafe')
  })
})

describe('convertKeyboardLayout and searchMatches', () => {
  it('converts English QWERTY to Ukrainian and Ukrainian to English QWERTY', () => {
    expect(convertKeyboardLayout('ghbdsn')).toBe('привіт')
    expect(convertKeyboardLayout('Ghbdsn')).toBe('Привіт')
    expect(convertKeyboardLayout('rb]d')).toBe('київ')
    expect(convertKeyboardLayout('[fhrsd')).toBe('харків')
    expect(convertKeyboardLayout("'duty")).toBe('євген')
    expect(convertKeyboardLayout(';syrf')).toBe('жінка')
    expect(convertKeyboardLayout(',skm')).toBe('біль')
    expect(convertKeyboardLayout('.hsq')).toBe('юрій')
    expect(convertKeyboardLayout('руддщ')).toBe('hello')
    expect(convertKeyboardLayout('Руддщ')).toBe('Hello')
    expect(convertKeyboardLayout('игеещт')).toBe('button')
    expect(convertKeyboardLayout('іудусе')).toBe('select')
  })

  it('respects explicit direction and leaves unmapped characters untouched', () => {
    expect(convertKeyboardLayout('12345', 'en-to-uk')).toBe('12345')
    expect(convertKeyboardLayout('ghbdsn', 'uk-to-en')).toBe('ghbdsn')
    expect(convertKeyboardLayout('', 'auto')).toBe('')
    expect(alternateSearchText('12345')).toBeUndefined()
  })

  it('matches both wrong keyboard layout directions without breaking direct matching', () => {
    expect(searchMatches('Привіт, світе', 'ghbdsn')).toBe(true)
    expect(searchMatches('Hello world', 'руддщ')).toBe(true)
    expect(searchMatches('Євген', "'duty")).toBe(true)
    expect(searchMatches('Привіт', 'ghbdsn', { keyboardLayout: false })).toBe(false)
    expect(searchMatches('Край', 'краи')).toBe(false)
    expect(autocompleteContains('Привіт', 'ghbdsn')).toBe(true)
    expect(autocompleteContains('Hello', 'руддщ')).toBe(true)
  })
})

describe('core component search integration (664-666)', () => {
  it('finds wrong-layout queries in Autocomplete and MultiAutocomplete without altering normal results', () => {
    const items = [
      { value: 'greet', label: 'Привіт' },
      { value: 'hello', label: 'Hello' },
      { value: 'apple', label: 'Apple' },
      { value: 'football', label: 'Футбол' },
      { value: 'yevhen', label: 'Євген' },
    ]
    const single = new AutocompleteState({ items })
    // Normal text: "a" matches Apple directly and does NOT pull in Футбол ("a" -> "ф").
    single.input('a')
    expect(single.filteredItems.map(item => item.value)).toEqual(['apple'])

    // Wrong layout EN -> UK.
    single.input('ghbdsn')
    expect(single.filteredItems.map(item => item.value)).toEqual(['greet'])

    // Leading apostrophe key intended as "є".
    single.input("'duty")
    expect(single.filteredItems.map(item => item.value)).toEqual(['yevhen'])

    // Wrong layout UK -> EN in MultiAutocomplete mode.
    const multi = new AutocompleteState({ items, selectionMode: 'multiple' })
    multi.input('руддщ')
    expect(multi.filteredItems.map(item => item.value)).toEqual(['hello'])
  })

  it('finds wrong-layout queries in CommandPalette in both directions', () => {
    const items = [
      { value: 'greet', label: 'Привіт', description: 'Вітальне повідомлення' },
      { value: 'open', label: 'Open report', keywords: ['звіт'] },
      { value: 'apple', label: 'Apple' },
      { value: 'football', label: 'Футбол' },
    ]
    const palette = new CommandPaletteState('test')
    palette.started = true

    // Normal text unchanged.
    palette.query = 'a'
    expect(palette.view({ items }).groups.flatMap(g => g.entries.map(e => e.item.value))).toEqual(['apple'])

    // EN -> UK.
    palette.query = 'ghbdsn'
    expect(palette.view({ items }).groups.flatMap(g => g.entries.map(e => e.item.value))).toEqual(['greet'])

    // UK -> EN.
    palette.query = 'щзут'
    expect(palette.view({ items }).groups.flatMap(g => g.entries.map(e => e.item.value))).toEqual(['open'])

    // Mixed multi-word with wrong layout on one word.
    expect(commandMatches(items[1]!, 'щзут звіт')).toBe(true)
  })

  it('finds wrong-layout and apostrophe queries in TreeSelect', () => {
    const state = new TreeSelectState('ts', {
      items: [
        {
          value: 'ua',
          label: 'Україна',
          children: [
            { value: 'kp', label: 'Кам’янець-Подільський' },
            { value: 'hi', label: 'Привіт' },
          ],
        },
        { value: 'en', label: 'Hello' },
      ],
      searchable: true,
    })
    state.setOpen(true)
    state.search('ghbdsn')
    expect(state.tree.matchedKeys).toEqual(['hi'])
    state.search('руддщ')
    expect(state.tree.matchedKeys).toEqual(['en'])
    state.search('камʼянець')
    expect(state.tree.matchedKeys).toEqual(['kp'])
  })

  it('finds wrong-layout and apostrophe queries in TransferList', () => {
    const state = new TransferListState('tl', {
      items: [
        { value: 'greet', label: 'Привіт' },
        { value: 'hello', label: 'Hello' },
        { value: 'kp', label: 'Кам’янець' },
        { value: 'apple', label: 'Apple' },
        { value: 'football', label: 'Футбол' },
      ],
    })
    state.search('available', 'a')
    expect(state.view.available.rows.map(row => row.value)).toEqual(['apple'])

    state.search('available', 'ghbdsn')
    expect(state.view.available.rows.map(row => row.value)).toEqual(['greet'])

    state.search('available', 'руддщ')
    expect(state.view.available.rows.map(row => row.value)).toEqual(['hello'])

    state.search('available', "кам'янець")
    expect(state.view.available.rows.map(row => row.value)).toEqual(['kp'])
  })

  it('finds wrong-layout country names and uses Ukrainian ordering in PhoneField', () => {
    const state = new PhoneFieldState('pf', { locale: 'uk', countries: ['UA', 'PL', 'DE', 'GB'] })
    state.show()
    state.search('erhf]yf')
    expect(state.view.entries.map(country => country.code)).toEqual(['UA'])
  })
})

describe('wrong keyboard layout does not add surprising matches', () => {
  it('ignores punctuation, numbers and very short queries', () => {
    for (const query of ['.', ',', ';', '[', '1.', '...', 'a', 'in', 'on', 'щт']) {
      expect(alternateSearchText(query), query).toBeUndefined()
    }
    expect(searchMatches('Юлія', '.')).toBe(false)
    expect(searchMatches('Штраф', 'in')).toBe(false)
    expect(autocompleteContains('Футбол', 'a')).toBe(false)
    expect(commandMatches({ value: 'x', label: 'Штраф' }, 'in')).toBe(false)
  })

  it('keeps every item for a query that is only an apostrophe', () => {
    const items = [{ value: 'a', label: 'Анна' }, { value: 'b', label: 'Євген' }]
    const state = new AutocompleteState({ items })
    state.input("'")
    expect(state.filteredItems).toHaveLength(2)
    const tree = new TreeSelectState('ts', { items, searchable: true })
    tree.setOpen(true)
    tree.search("'")
    expect(tree.tree.rows).toHaveLength(2)
  })

  it('counts a query of several short words as a whole', () => {
    expect(commandMatches({ value: 'x', label: 'Я на роботі' }, 'z yf')).toBe(true)
    const tree = new TreeSelectState('ts', { items: [{ value: 'x', label: 'Я на роботі' }], searchable: true })
    tree.setOpen(true)
    tree.search('z yf')
    expect(tree.tree.matchedKeys).toEqual(['x'])
  })

  it('uses the other layout only when nothing in the whole list matches as typed', () => {
    const items = [{ value: 'typed', label: 'Ghbdsn code' }, { value: 'other', label: 'Привіт' }]
    const autocomplete = new AutocompleteState({ items })
    autocomplete.input('ghbdsn')
    expect(autocomplete.filteredItems.map(item => item.value)).toEqual(['typed'])

    const palette = new CommandPaletteState('test')
    palette.started = true
    palette.query = 'ghbdsn'
    expect(palette.view({ items }).groups.flatMap(group => group.entries.map(entry => entry.item.value))).toEqual(['typed'])

    const tree = new TreeSelectState('ts', { items, searchable: true })
    tree.setOpen(true)
    tree.search('ghbdsn')
    expect(tree.tree.matchedKeys).toEqual(['typed'])

    const transfer = new TransferListState('tl', { items })
    transfer.search('available', 'ghbdsn')
    expect(transfer.view.available.rows.map(row => row.value)).toEqual(['typed'])
  })
})
