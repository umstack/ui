import type { CommandItem, UmCommandPalette } from '@umstack/web'
import { registry } from '../registry'
import {
  categoryLabel,
  componentCount,
  getLoadedCategoryMap,
  getLoadedDescriptionMap,
  getLocale,
  t,
  translateDescription,
} from '../i18n'
import { buildSearchIndex, searchComponents, type SearchableComponent } from '../shell-search'
import {
  developerToolSearchCategory,
  developerToolSearchEntries,
  developerToolUkDescriptions,
} from './developer-tools-data'

export interface SearchPaletteOptions {
  hotkey: string
  onSelect: (slug: string) => void
  /** Runs before the palette opens and stores the focused element. */
  onBeforeOpen: () => void
}

export interface SearchPaletteHandle {
  open: (initialQuery?: string) => void
  isOpen: () => boolean
  updateLocale: () => void
}

/** Site search on `um-command-palette`. The shell search ranks results across English and the active language. */
export function createSearchPalette(options: SearchPaletteOptions): SearchPaletteHandle {
  const searchEntries: SearchableComponent[] = [...registry, ...developerToolSearchEntries]
  let descriptions: Readonly<Record<string, string>> = {}
  let index = buildSearchIndex(searchEntries)
  const palette = document.createElement('um-command-palette') as UmCommandPalette
  let query = ''

  function renderResults() {
    const trimmed = query.trim()
    palette.setAttribute('empty-content', `${t('search.emptyTitle', { query: trimmed })}. ${t('search.emptyHint')}`)
    palette.items = searchComponents(index, query).map(({ entry }): CommandItem => {
      const category = entry.category === developerToolSearchCategory.en
        ? t('nav.developerTools')
        : categoryLabel(entry.category)
      const description = descriptions[entry.description] ?? translateDescription(entry.description)
      // Headings would regroup ranked results, so a search names the category in each row instead.
      return trimmed
        ? { value: entry.slug, label: entry.name, description: `${category} · ${description}` }
        : { value: entry.slug, label: entry.name, description, section: category }
    })
  }

  function updateLocale() {
    // The developer tools have Ukrainian texts only; the other languages show the English ones.
    descriptions = { ...getLoadedDescriptionMap(), ...(getLocale() === 'uk' ? developerToolUkDescriptions : {}) }
    index = buildSearchIndex(searchEntries, descriptions, {
      ...getLoadedCategoryMap(),
      [developerToolSearchCategory.en]: t('nav.developerTools'),
    })
    palette.setAttribute('label', t('search.dialogTitle'))
    palette.setAttribute('placeholder', t('search.placeholder'))
    palette.setAttribute('close-label', t('search.close'))
    palette.formatResults = (count) => query.trim() ? t('search.count', { count }) : componentCount(count)
    renderResults()
  }

  palette.id = 'site-search'
  palette.setAttribute('filter', 'false')
  palette.setAttribute('hotkey', options.hotkey)
  palette.addEventListener('um-query-change', (event) => {
    query = (event as CustomEvent<{ query: string }>).detail.query
    renderResults()
  })
  palette.addEventListener('um-open-change', (event) => {
    // A search from the not-found page fills the field for one opening only.
    if ((event as CustomEvent<{ open: boolean }>).detail.open) options.onBeforeOpen()
    else palette.removeAttribute('default-query')
  })
  palette.addEventListener('um-action', (event) => {
    options.onSelect((event as CustomEvent<{ value: string }>).detail.value)
  })
  updateLocale()
  document.body.append(palette)

  return {
    open(initialQuery) {
      options.onBeforeOpen()
      if (initialQuery) palette.setAttribute('default-query', initialQuery)
      palette.showModal()
    },
    isOpen: () => palette.open,
    updateLocale,
  }
}
