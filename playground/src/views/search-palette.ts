import type { CommandItem, UmCommandPalette } from '@umstack/web'
import { registry } from '../registry'
import { catalogUk, categoryNamesUk } from '../catalog-uk'
import { categoryLabel, componentCount, getLocale, t, translateDescription } from '../i18n'
import { buildSearchIndex, searchComponents, type SearchableComponent } from '../shell-search'
import {
  developerToolSearchCategory,
  developerToolSearchEntries,
  developerToolUkDescriptions,
} from './developer-tools-data'
import { agentToolsLabel } from './agent-tools-messages'
import { propsManifestLabel } from './props-manifest-messages'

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

/** Site search on `um-command-palette`. The shell search ranks the results, because it matches both languages. */
export function createSearchPalette(options: SearchPaletteOptions): SearchPaletteHandle {
  const searchEntries: SearchableComponent[] = [...registry, ...developerToolSearchEntries]
  const ukDescriptions = { ...catalogUk, ...developerToolUkDescriptions }
  const ukCategories = { ...categoryNamesUk, [developerToolSearchCategory.en]: developerToolSearchCategory.uk }
  const index = buildSearchIndex(searchEntries, ukDescriptions, ukCategories)
  const palette = document.createElement('um-command-palette') as UmCommandPalette
  let query = ''

  function renderResults() {
    const trimmed = query.trim()
    const lower = trimmed.toLowerCase()
    const isUk = getLocale() === 'uk'
    const toolsSection = isUk ? 'Інструменти' : 'Tools'
    const toolPages = [
      {
        value: 'agent-tools',
        label: agentToolsLabel(),
        description: isUk
          ? 'Пошук за потребою, перевірка коду, навички та оцінка 10 екранів'
          : 'Need-based finder, code rule checker, consumer skills, and 10-screen eval',
        keywords: 'agent tools mcp find_component check_code skills eval агент перевірка пошук',
      },
      {
        value: 'props-manifest',
        label: propsManifestLabel(),
        description: isUk
          ? 'Машиночитний JSON усіх властивостей із типів TypeScript'
          : 'Machine-readable JSON of all component props extracted from types',
        keywords: 'props manifest json types schema властивості список типів',
      },
    ]
    const matchedTools: CommandItem[] = toolPages
      .filter(page => !lower || `${page.value} ${page.label} ${page.description} ${page.keywords}`.toLowerCase().includes(lower))
      .map(page => trimmed
        ? { value: page.value, label: page.label, description: `${toolsSection} · ${page.description}` }
        : { value: page.value, label: page.label, description: page.description, section: toolsSection })

    palette.setAttribute('empty-content', `${t('search.emptyTitle', { query: trimmed })}. ${t('search.emptyHint')}`)
    const matchedComponents = searchComponents(index, query).map(({ entry }): CommandItem => {
      const category = entry.category === developerToolSearchCategory.en
        ? (isUk ? developerToolSearchCategory.uk : developerToolSearchCategory.en)
        : categoryLabel(entry.category)
      const description = isUk
        ? (ukDescriptions[entry.description] ?? translateDescription(entry.description))
        : translateDescription(entry.description)
      // Headings would regroup ranked results, so a search names the category in each row instead.
      return trimmed
        ? { value: entry.slug, label: entry.name, description: `${category} · ${description}` }
        : { value: entry.slug, label: entry.name, description, section: category }
    })
    palette.items = [...matchedTools, ...matchedComponents]
  }

  function updateLocale() {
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
