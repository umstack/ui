import type { CommandItem, UmCommandPalette } from '@umstack/web'
import { registry } from '../registry'
import { catalogUk, categoryNamesUk } from '../catalog-uk'
import { categoryLabel, componentCount, getLocale, t, translateDescription } from '../i18n'
import { buildSearchIndex, searchComponents, type SearchableComponent } from '../shell-search'
import { BUILTIN_DOCS_PAGES } from '../docs-pages'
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

/** Site search on `um-command-palette`. Ranks components and full-text guide sections across EN/UK. */
export function createSearchPalette(options: SearchPaletteOptions): SearchPaletteHandle {
  const searchEntries: SearchableComponent[] = [...registry, ...developerToolSearchEntries]
  const ukDescriptions = { ...catalogUk, ...developerToolUkDescriptions }
  const ukCategories = { ...categoryNamesUk, [developerToolSearchCategory.en]: developerToolSearchCategory.uk }
  const index = buildSearchIndex(searchEntries, ukDescriptions, ukCategories)
  let guideIndex: readonly GuideSearchEntry[] = buildGuideSearchIndex([], BUILTIN_DOCS_PAGES)
  let guidesLoaded = false
  let guidesLoading: Promise<void> | null = null
  const palette = document.createElement('um-command-palette') as UmCommandPalette
  let query = ''

  function ensureGuidesLoaded() {
    if (guidesLoaded || guidesLoading) return
    guidesLoading = import('../guide-loader')
      .then((mod) => {
        guideIndex = mod.getGuideSearchIndex()
        guidesLoaded = true
        if (query.trim()) renderResults()
      })
      .catch(() => {
        guidesLoading = null
      })
  }

  function renderResults() {
    const trimmed = query.trim()
    const locale = getLocale()
    palette.setAttribute('empty-content', `${t('search.emptyTitle', { query: trimmed })}. ${t('search.emptyHint')}`)

    const componentItems = searchComponents(index, query).map(({ entry }): CommandItem => {
      const category = entry.category === developerToolSearchCategory.en
        ? (locale === 'uk' ? developerToolSearchCategory.uk : developerToolSearchCategory.en)
        : categoryLabel(entry.category)
      const description = locale === 'uk'
        ? (ukDescriptions[entry.description] ?? translateDescription(entry.description))
        : translateDescription(entry.description)
      // Headings would regroup ranked results, so a search names the category in each row instead.
      return trimmed
        ? { value: entry.slug, label: entry.name, description: `${category} · ${description}` }
        : { value: entry.slug, label: entry.name, description, section: category }
    })

    if (!trimmed) {
      const pageItems: CommandItem[] = BUILTIN_DOCS_PAGES.map(page => ({
        value: page.route,
        label: locale === 'uk' ? page.titleUk : page.titleEn,
        description: locale === 'uk' ? page.summaryUk : page.summaryEn,
        section: t('search.pagesSection'),
      }))
      palette.items = [...pageItems, ...componentItems]
      return
    }

    const guideMatches = searchGuides(guideIndex, trimmed, 10)
    const guideItems: CommandItem[] = guideMatches.map(({ item, excerpt }) => {
      const baseTitle = locale === 'uk' && item.titleUk ? item.titleUk : item.titleEn
      const label = item.sectionHeading ? `${baseTitle} — ${item.sectionHeading}` : baseTitle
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
