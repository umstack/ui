import type { CommandItem, UmCommandPalette } from '@umstack/web'
import { registry } from '../registry'
import {
  categoryLabel,
  componentCount,
  getContentLocale,
  getLoadedCategoryMap,
  getLoadedDescriptionMap,
  t,
  translateDescription,
} from '../i18n'
import { buildSearchIndex, searchComponents, type SearchableComponent } from '../shell-search'
import { BUILTIN_DOCS_PAGES, docsPageSummary, docsPageTitle } from '../docs-pages'
import {
  buildGuideSearchIndex,
  searchGuides,
  type GuideSearchEntry,
} from '../guide-search'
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

/** Site search on `um-command-palette`. Ranks components and full-text guide sections in English and the active language. */
export function createSearchPalette(options: SearchPaletteOptions): SearchPaletteHandle {
  const searchEntries: SearchableComponent[] = [...registry, ...developerToolSearchEntries]
  let descriptions: Readonly<Record<string, string>> = {}
  let index = buildSearchIndex(searchEntries)
  let guideIndex: readonly GuideSearchEntry[] = []
  let loadGuideIndex: (() => readonly GuideSearchEntry[]) | null = null
  let guidesLoading: Promise<void> | null = null
  const palette = document.createElement('um-command-palette') as UmCommandPalette
  let query = ''

  function ensureGuidesLoaded() {
    if (loadGuideIndex || guidesLoading) return
    guidesLoading = import('../guide-loader')
      .then((mod) => {
        loadGuideIndex = mod.getGuideSearchIndex
        guideIndex = loadGuideIndex()
        if (query.trim()) renderResults()
      })
      .catch(() => {
        guidesLoading = null
      })
  }

  function renderResults() {
    const trimmed = query.trim()
    palette.setAttribute('empty-content', `${t('search.emptyTitle', { query: trimmed })}. ${t('search.emptyHint')}`)

    const componentItems = searchComponents(index, query).map(({ entry }): CommandItem => {
      const category = entry.category === developerToolSearchCategory.en
        ? docsPageTitle('developer-tools')
        : categoryLabel(entry.category)
      const description = descriptions[entry.description] ?? translateDescription(entry.description)
      // Headings would regroup ranked results, so a search names the category in each row instead.
      return trimmed
        ? { value: entry.slug, label: entry.name, description: `${category} · ${description}` }
        : { value: entry.slug, label: entry.name, description, section: category }
    })

    if (!trimmed) {
      const pageItems: CommandItem[] = BUILTIN_DOCS_PAGES.map(({ route }) => ({
        value: route,
        label: docsPageTitle(route),
        description: docsPageSummary(route),
        section: t('search.pagesSection'),
      }))
      palette.items = [...pageItems, ...componentItems]
      return
    }

    const guideMatches = searchGuides(guideIndex, trimmed, 10)
    const guideItems: CommandItem[] = guideMatches.map(({ item, excerpt }) => {
      const label = item.sectionHeading ? `${item.title} — ${item.sectionHeading}` : item.title
      const prefix = item.kind === 'page' ? t('search.pagesSection') : t('search.guidesSection')
      return {
        value: item.route,
        label,
        description: excerpt ? `${prefix} · ${excerpt}` : prefix,
      }
    })

    palette.items = [...componentItems, ...guideItems]
  }

  function updateLocale() {
    // The developer tools have Ukrainian texts only; the other languages show the English ones.
    descriptions = { ...getLoadedDescriptionMap(), ...(getContentLocale() === 'uk' ? developerToolUkDescriptions : {}) }
    index = buildSearchIndex(searchEntries, descriptions, {
      ...getLoadedCategoryMap(),
      [developerToolSearchCategory.en]: docsPageTitle('developer-tools'),
    })
    guideIndex = loadGuideIndex?.() ?? buildGuideSearchIndex([])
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
    ensureGuidesLoaded()
    renderResults()
  })
  palette.addEventListener('um-open-change', (event) => {
    // A search from the not-found page fills the field for one opening only.
    if ((event as CustomEvent<{ open: boolean }>).detail.open) {
      options.onBeforeOpen()
      ensureGuidesLoaded()
    } else {
      palette.removeAttribute('default-query')
    }
  })
  palette.addEventListener('um-action', (event) => {
    options.onSelect((event as CustomEvent<{ value: string }>).detail.value)
  })
  updateLocale()
  document.body.append(palette)

  return {
    open(initialQuery) {
      options.onBeforeOpen()
      ensureGuidesLoaded()
      if (initialQuery) palette.setAttribute('default-query', initialQuery)
      palette.showModal()
    },
    isOpen: () => palette.open,
    updateLocale,
  }
}
