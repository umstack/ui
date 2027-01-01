import { createIconElement, iconSearch, iconX } from '@umstack/icons'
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
import { el } from '../ui'

export interface SearchPaletteOptions {
  hotkey: string
  onSelect: (slug: string) => void
  /** Runs before the palette opens so the caller can close overlays and settle focus. */
  onBeforeOpen: () => void
}

export interface SearchPaletteHandle {
  open: (initialQuery?: string) => void
  close: () => void
  isOpen: () => boolean
  updateLocale: () => void
}

interface PaletteItem {
  value: string
  label: string
  description: string
  section?: string
}

/** Native `<dialog>` search palette with `<input type="search">`. Ranks components, docs pages, and guide sections. */
export function createSearchPalette(options: SearchPaletteOptions): SearchPaletteHandle {
  const searchEntries: SearchableComponent[] = [...registry, ...developerToolSearchEntries]
  let descriptions: Readonly<Record<string, string>> = {}
  let index = buildSearchIndex(searchEntries)
  let guideIndex: readonly GuideSearchEntry[] = []
  let loadGuideIndex: (() => readonly GuideSearchEntry[]) | null = null
  let guidesLoading: Promise<void> | null = null

  let query = ''
  let activeIndex = -1
  let items: PaletteItem[] = []
  let optionNodes: HTMLElement[] = []
  let returnFocusTo: HTMLElement | null = null
  let skipFocusReturn = false

  const listId = 'site-search-list'

  const searchIcon = createIconElement(iconSearch, {
    size: 18,
    strokeWidth: 1.75,
    className: 'search-dialog__icon',
  })
  const input = el('input', {
    className: 'search-dialog__input',
    type: 'search',
    autocomplete: 'off',
    spellcheck: 'false',
    autocapitalize: 'off',
    enterkeyhint: 'go',
    role: 'combobox',
    'aria-autocomplete': 'list',
    'aria-haspopup': 'listbox',
    'aria-controls': listId,
    'aria-expanded': 'false',
  }) as HTMLInputElement

  const closeIcon = createIconElement(iconX, {
    size: 18,
    strokeWidth: 1.75,
    className: 'search-dialog__close-icon',
  })
  const closeButton = el(
    'button',
    {
      type: 'button',
      className: 'search-dialog__close',
      onClick() {
        closeDialog(false)
      },
    },
    closeIcon,
  ) as HTMLButtonElement

  const header = el('div', { className: 'search-dialog__header' }, searchIcon, input, closeButton)
  const list = el('div', { className: 'search-dialog__list', id: listId, role: 'listbox' })
  const empty = el('p', { className: 'search-dialog__empty', 'aria-hidden': 'true' })
  const status = el('div', { className: 'search-dialog__status', role: 'status', 'aria-live': 'polite' })
  const panel = el('div', { className: 'search-dialog__panel' }, header, list, empty, status)
  const dialog = el('dialog', { className: 'search-dialog', id: 'site-search' }, panel) as HTMLDialogElement

  function ensureGuidesLoaded() {
    if (loadGuideIndex || guidesLoading) return
    guidesLoading = import('../guide-loader')
      .then((mod) => {
        loadGuideIndex = mod.getGuideSearchIndex
        guideIndex = loadGuideIndex()
        if (query.trim().length > 0) renderResults()
      })
      .catch(() => {
        guidesLoading = null
      })
  }

  function buildItems(): PaletteItem[] {
    const trimmed = query.trim()
    const componentItems: PaletteItem[] = searchComponents(index, query).map(({ entry }) => {
      const category = entry.category === developerToolSearchCategory.en
        ? docsPageTitle('developer-tools')
        : categoryLabel(entry.category)
      const mapped = descriptions[entry.description]
      const description = mapped !== undefined ? mapped : translateDescription(entry.description)
      if (trimmed.length > 0) {
        return { value: entry.slug, label: entry.name, description: `${category} · ${description}` }
      }
      return { value: entry.slug, label: entry.name, description, section: category }
    })

    if (trimmed.length === 0) {
      const pageItems: PaletteItem[] = BUILTIN_DOCS_PAGES.map(({ route }) => ({
        value: route,
        label: docsPageTitle(route),
        description: docsPageSummary(route),
        section: t('search.pagesSection'),
      }))
      return [...pageItems, ...componentItems]
    }

    const guideMatches = searchGuides(guideIndex, trimmed, 10)
    const guideItems: PaletteItem[] = guideMatches.map(({ item, excerpt }) => {
      const label = item.sectionHeading ? `${item.title} — ${item.sectionHeading}` : item.title
      const prefix = item.kind === 'page' ? t('search.pagesSection') : t('search.guidesSection')
      return {
        value: item.route,
        label,
        description: excerpt ? `${prefix} · ${excerpt}` : prefix,
      }
    })
    return [...componentItems, ...guideItems]
  }

  function syncActive(scroll: boolean) {
    for (let i = 0; i < optionNodes.length; i++) {
      const node = optionNodes[i]
      if (!node) continue
      const isActive = i === activeIndex
      node.setAttribute('aria-selected', String(isActive))
      node.toggleAttribute('data-active', isActive)
    }

    const activeNode = activeIndex >= 0 ? optionNodes[activeIndex] : undefined
    if (activeNode) {
      input.setAttribute('aria-activedescendant', activeNode.id)
      if (scroll) {
        if (activeIndex === 0) {
          list.scrollTop = 0
        } else if (typeof activeNode.scrollIntoView === 'function') {
          activeNode.scrollIntoView({ block: 'nearest' })
        }
      }
    } else {
      input.removeAttribute('aria-activedescendant')
    }
  }

  function createOptionNode(item: PaletteItem, idx: number): HTMLElement {
    const optionId = `site-search-option-${idx}`
    const descId = `site-search-desc-${idx}`
    const labelNode = el('span', { className: 'search-dialog__label' }, item.label)
    const children: (Node | null)[] = [labelNode]
    const attrs: Record<string, string | ((event: Event) => void)> = {
      id: optionId,
      className: 'search-dialog__item',
      role: 'option',
      'aria-selected': 'false',
      onClick() {
        selectIndex(idx)
      },
    }
    if (item.description.length > 0) {
      attrs['aria-describedby'] = descId
      children.push(el('span', { className: 'search-dialog__desc', id: descId, 'aria-hidden': 'true' }, item.description))
    }
    return el('div', attrs, ...children)
  }

  function renderResults() {
    const trimmed = query.trim()
    items = buildItems()
    optionNodes = []

    const total = items.length
    input.setAttribute('aria-expanded', String(total > 0))
    list.hidden = total === 0
    empty.hidden = total > 0

    if (total === 0) {
      const emptyMessage = `${t('search.emptyTitle', { query: trimmed })}. ${t('search.emptyHint')}`
      empty.textContent = emptyMessage
      status.textContent = emptyMessage
      list.replaceChildren()
      activeIndex = -1
      syncActive(false)
      return
    }

    const summaryText = trimmed.length > 0 ? t('search.count', { count: total }) : componentCount(total)
    status.textContent = summaryText
    empty.textContent = ''

    const fragment = document.createDocumentFragment()
    if (trimmed.length === 0) {
      const grouped = new Map<string, HTMLElement[]>()
      for (let i = 0; i < items.length; i++) {
        const item = items[i]
        if (!item) continue
        const node = createOptionNode(item, i)
        optionNodes.push(node)
        const sectionName = item.section ?? ''
        const bucket = grouped.get(sectionName)
        if (bucket) {
          bucket.push(node)
        } else {
          grouped.set(sectionName, [node])
        }
      }
      for (const [sectionName, nodes] of grouped) {
        const groupEl = el('div', { className: 'search-dialog__group' })
        if (sectionName.length > 0) {
          groupEl.setAttribute('role', 'group')
          groupEl.setAttribute('aria-label', sectionName)
          groupEl.append(el('div', { className: 'search-dialog__heading', 'aria-hidden': 'true' }, sectionName))
        }
        groupEl.append(...nodes)
        fragment.append(groupEl)
      }
    } else {
      for (let i = 0; i < items.length; i++) {
        const item = items[i]
        if (!item) continue
        const node = createOptionNode(item, i)
        optionNodes.push(node)
        fragment.append(node)
      }
    }

    list.replaceChildren(fragment)
    list.scrollTop = 0
    activeIndex = 0
    syncActive(false)
  }

  function moveActive(delta: number) {
    const count = items.length
    if (count === 0) return
    if (activeIndex < 0) {
      activeIndex = 0
    } else {
      activeIndex = (activeIndex + delta + count) % count
    }
    syncActive(true)
  }

  function jumpActive(delta: number) {
    const count = items.length
    if (count === 0) return
    const next = Math.max(0, Math.min(count - 1, (activeIndex < 0 ? 0 : activeIndex) + delta))
    activeIndex = next
    syncActive(true)
  }

  function selectIndex(idx: number) {
    const chosen = items[idx]
    if (!chosen) return
    skipFocusReturn = true
    if (dialog.open) dialog.close()
    options.onSelect(chosen.value)
  }

  function openDialog(initialQuery?: string) {
    options.onBeforeOpen()
    ensureGuidesLoaded()
    returnFocusTo = document.activeElement instanceof HTMLElement ? document.activeElement : null
    skipFocusReturn = false
    query = initialQuery ?? ''
    input.value = query
    renderResults()
    if (!dialog.open) {
      dialog.showModal()
    }
    input.focus()
    if (query.length > 0) {
      input.setSelectionRange(query.length, query.length)
    }
  }

  function closeDialog(fromSelection: boolean) {
    skipFocusReturn = fromSelection
    if (dialog.open) dialog.close()
  }

  dialog.addEventListener('close', () => {
    query = ''
    input.value = ''
    const target = returnFocusTo
    returnFocusTo = null
    if (!skipFocusReturn && target && target.isConnected) {
      target.focus()
    }
    skipFocusReturn = false
  })

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      closeDialog(false)
    }
  })

  input.addEventListener('input', () => {
    query = input.value
    ensureGuidesLoaded()
    renderResults()
  })

  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      moveActive(1)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      moveActive(-1)
    } else if (event.key === 'PageDown') {
      event.preventDefault()
      jumpActive(8)
    } else if (event.key === 'PageUp') {
      event.preventDefault()
      jumpActive(-8)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      if (activeIndex >= 0 && items[activeIndex]) {
        selectIndex(activeIndex)
      }
    } else if (event.key === 'Escape') {
      event.preventDefault()
      closeDialog(false)
    }
  })

  document.addEventListener('keydown', (event) => {
    if ((event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'k') {
      event.preventDefault()
      if (dialog.open) {
        closeDialog(false)
      } else {
        openDialog()
      }
    }
  })

  function updateLocale() {
    descriptions = {
      ...getLoadedDescriptionMap(),
      ...(getContentLocale() === 'uk' ? developerToolUkDescriptions : {}),
    }
    index = buildSearchIndex(searchEntries, descriptions, {
      ...getLoadedCategoryMap(),
      [developerToolSearchCategory.en]: docsPageTitle('developer-tools'),
    })
    guideIndex = loadGuideIndex ? loadGuideIndex() : buildGuideSearchIndex([])
    const dialogTitle = t('search.dialogTitle')
    dialog.setAttribute('aria-label', dialogTitle)
    input.setAttribute('aria-label', dialogTitle)
    input.placeholder = t('search.placeholder')
    list.setAttribute('aria-label', dialogTitle)
    closeButton.setAttribute('aria-label', t('search.close'))
    renderResults()
  }

  updateLocale()
  document.body.append(dialog)

  return {
    open: openDialog,
    close: () => closeDialog(false),
    isOpen: () => dialog.open,
    updateLocale,
  }
}
