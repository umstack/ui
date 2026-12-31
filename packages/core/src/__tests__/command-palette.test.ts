import { afterEach, describe, expect, it, vi } from 'vitest'
import { CommandPaletteState, commandMatches } from '../command-palette.js'
import type { CommandItem, CommandPaletteOptions } from '../command-palette.js'
import { describeHotkey } from '../hotkey.js'

afterEach(() => vi.unstubAllGlobals())

const matches = (label: string, query: string) => commandMatches({ value: 'x', label }, query)

function search(items: CommandItem[], query: string, options: CommandPaletteOptions = {}) {
  const state = new CommandPaletteState('test')
  state.started = true
  state.query = query
  return state.view({ ...options, items })
}
const values = (view: ReturnType<typeof search>) => view.groups.flatMap(group => group.entries.map(entry => entry.item.value))

describe('command search text', () => {
  it.each([
    ['ЇЖАК', 'їжак'],
    ['Є питання', 'є ПИТ'],
    ['Комп’ютер', "комп'ютер"],
    ['Памʼять', 'память'],
    ['Ґрунт', 'грунт'],
    // macOS file names and stressed dictionary text arrive decomposed.
    ['Мои\u0306 і\u0308жак', 'мой їжак'],
    ['за\u0301мок', 'замок'],
    ['Résumé', 'resume'],
    // A Hangul syllable that is still being typed.
    ['한국', '하'],
  ])('finds %s by %s', (label, query) => expect(matches(label, query)).toBe(true))

  it.each([['Мій', 'міи'], ['Їжа', 'іжа'], ['Кит', 'кіт'], ['दिल्ली', 'दल']])('keeps the letters of %s apart from %s', (label, query) => {
    expect(matches(label, query)).toBe(false)
  })

  it('requires every word, in any order and any field', () => {
    const item = { value: 'x', label: 'Open report', keywords: ['звіт'], description: 'Last year' }
    expect(commandMatches(item, 'year звіт open')).toBe(true)
    expect(commandMatches(item, 'open invoice')).toBe(false)
  })
})

it('ranks label starts over word starts, keywords and descriptions, and moves whole sections', () => {
  const view = search([
    { value: 'description', label: 'Alpha', section: 'A', description: 'theme' },
    { value: 'keyword', label: 'Beta', section: 'A', keywords: ['theme'] },
    { value: 'word', label: 'Dark theme', section: 'B' },
    { value: 'start', label: 'Theme', section: 'B' },
  ], 'theme')
  expect(values(view)).toEqual(['start', 'word', 'keyword', 'description'])
  expect(view.groups.map(group => group.section)).toEqual(['B', 'A'])
  expect(view.active?.item.value).toBe('start')
})

it('keeps the authored order for a custom filter and renders a repeated value once', () => {
  const items = [{ value: 'a', label: 'Beta' }, { value: 'b', label: 'Theme' }, { value: 'a', label: 'Alpha theme' }]
  const view = search(items, 'theme', { filter: commandMatches })
  expect(values(view)).toEqual(['a', 'b'])
})

it('keeps the command the user moved to when more results arrive', () => {
  const state = new CommandPaletteState('test')
  state.started = true
  const later = { value: 'later', label: 'Later' }
  const chosen = { value: 'chosen', label: 'Chosen' }
  expect(state.view({ items: [chosen] }).active?.item.value).toBe('chosen')
  expect(state.view({ items: [later, chosen] }).active?.item.value).toBe('later')
  state.activeValue = 'chosen'
  expect(state.view({ items: [later, chosen] }).active?.item.value).toBe('chosen')
  expect(state.view({ items: [later] }).active?.item.value).toBe('later')
})

it.each([
  ['MacIntel', 'mod+shift+p', ['⇧', '⌘', 'P'], 'Shift+Meta+P'],
  ['Win32', 'mod+shift+p', ['Ctrl', 'Shift', 'P'], 'Control+Shift+P'],
  ['Win32', 'alt+up', ['Alt', '↑'], 'Alt+ArrowUp'],
])('describes a shortcut on %s: %s', (platform, hotkey, keys, ariaKeyShortcuts) => {
  vi.stubGlobal('navigator', { platform, userAgent: '' })
  expect(describeHotkey(hotkey)).toEqual({ keys, ariaKeyShortcuts })
})

describe('command palette nested pages, recents, and favourites', () => {
  it('shows Favourites and Recent sections at root when query is empty without duplicating items', () => {
    const state = new CommandPaletteState('test')
    state.started = true
    const items: CommandItem[] = [
      { value: 'open', label: 'Open file', section: 'Files' },
      { value: 'save', label: 'Save file', section: 'Files' },
      { value: 'export', label: 'Export PDF', section: 'Files' },
    ]
    const view = state.view({
      items,
      allowFavorites: true,
      defaultFavoriteValues: ['export'],
      showRecent: true,
      defaultRecentValues: ['save', 'export'],
    })
    expect(view.groups.map(g => g.section)).toEqual(['Favourites', 'Recent', 'Files'])
    expect(view.groups[0]!.entries.map(e => e.item.value)).toEqual(['export'])
    expect(view.groups[1]!.entries.map(e => e.item.value)).toEqual(['save'])
    expect(view.groups[2]!.entries.map(e => e.item.value)).toEqual(['open'])
  })

  it('switches view items to nested page children and updates label to page title', () => {
    const state = new CommandPaletteState('test')
    state.started = true
    const children: CommandItem[] = [
      { value: 'light', label: 'Light theme' },
      { value: 'dark', label: 'Dark theme' },
    ]
    state.pages = [{ value: 'theme', title: 'Appearance', items: children }]
    const view = state.view({ items: [{ value: 'theme', label: 'Change theme', pageTitle: 'Appearance', children }] })
    expect(view.label).toBe('Appearance')
    expect(view.pages).toHaveLength(1)
    expect(values(view)).toEqual(['light', 'dark'])
  })
})
