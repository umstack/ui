import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { shortInitials } from './avatar.js'
import { CollectionTypeahead } from './collection.js'
import { inlineArrowStep } from './direction.js'
import { safeLink } from './safe-link.js'
import { foldSearchText } from './search-text.js'
import { view } from './element-view.js'
import type { ViewContent, ViewElement } from './element-view.js'
import { eventElement, isPlainKey, ViewController } from './element-view-controller.js'

export type OrgChartOrientation = 'vertical' | 'horizontal'
export type OrgChartSelectionMode = 'none' | 'single' | 'multiple'

/** One person, role, or unit in an organization chart. Compatible with `TreeItem`. */
export interface OrgChartNode {
  value: string
  label: string
  /** Role or job title displayed under the name. */
  title?: string
  department?: string
  subtitle?: string
  badge?: string
  /** Image address. The initials take its place when it cannot be loaded. */
  avatar?: string
  initials?: string
  /** Cannot be selected. Its branch still opens. */
  disabled?: boolean
  children?: readonly OrgChartNode[]
}

export interface OrgChartLabels {
  chart: string
  empty: string
  expand: (label: string, count: number) => string
  collapse: (label: string, count: number) => string
  expandAll: string
  collapseAll: string
  searchLabel: string
  searchPlaceholder: string
  clearSearch: string
  directReports: (count: number) => string
  searchResults: (count: number) => string
  expanded: (label: string) => string
  collapsed: (label: string) => string
  selected: (label: string) => string
  deselected: (label: string) => string
}

export interface OrgChartOptions {
  items: readonly OrgChartNode[]
  /** Accessible name of the chart. */
  label?: string
  orientation?: OrgChartOrientation
  selectionMode?: OrgChartSelectionMode
  selectedKeys?: Iterable<string>
  defaultSelectedKeys?: Iterable<string>
  expandedKeys?: Iterable<string>
  defaultExpandedKeys?: Iterable<string>
  searchable?: boolean
  hideToolbar?: boolean
  disabled?: boolean
  labels?: Partial<OrgChartLabels>
  /** Language of the texts. Adapters pass the one from the nearest provider. */
  i18n?: I18nContextValue
  onSelectionChange?: (keys: string[]) => void
  onExpandedChange?: (keys: string[]) => void
  onAction?: (node: OrgChartNode) => void
}

export interface OrgChartEntry {
  node: OrgChartNode
  parent: string | undefined
  children: string[]
  level: number
  position: number
  setSize: number
  subtreeSize: number
}

export interface OrgChartIndex {
  entries: Map<string, OrgChartEntry>
  roots: string[]
  allKeys: string[]
  branchKeys: string[]
}

const orgChartLabels = /* @__PURE__ */ labelTable<OrgChartLabels>(({ t }) => {
  const reports = (count: number) => t('orgChart.directReports', { one: '{count} report', other: '{count} reports' }, { count })
  return {
    chart: t('orgChart.chart', 'Organization chart'),
    empty: t('orgChart.empty', 'No organization members'),
    expand: (label, count) => t('orgChart.expandNode', 'Expand {label} ({reports})', { label, reports: reports(count) }),
    collapse: (label, count) => t('orgChart.collapseNode', 'Collapse {label} ({reports})', { label, reports: reports(count) }),
    expandAll: t('orgChart.expandAll', 'Expand all'),
    collapseAll: t('orgChart.collapseAll', 'Collapse all'),
    searchLabel: t('orgChart.searchLabel', 'Search organization'),
    searchPlaceholder: t('orgChart.searchPlaceholder', 'Search people or roles…'),
    clearSearch: t('orgChart.clearSearch', 'Clear search'),
    directReports: reports,
    searchResults: count => (count === 0
      ? t('orgChart.noResults', 'No matching members')
      : t('orgChart.searchFound', { one: '{count} match found', other: '{count} matches found' }, { count })),
    expanded: label => t('orgChart.expanded', '{label} expanded', { label }),
    collapsed: label => t('orgChart.collapsed', '{label} collapsed', { label }),
    selected: label => t('orgChart.selected', '{label} selected', { label }),
    deselected: label => t('orgChart.deselected', '{label} deselected', { label }),
  }
})

/** Build an O(N) lookup index for an org tree. Duplicate values are ignored safely. */
export function indexOrgChart(items: readonly OrgChartNode[]): OrgChartIndex {
  const entries = new Map<string, OrgChartEntry>()
  const roots: string[] = []
  const allKeys: string[] = []
  const branchKeys: string[] = []

  const visitList = (list: readonly OrgChartNode[], parent: string | undefined, level: number): string[] => {
    const valid: OrgChartNode[] = []
    for (const item of list) {
      if (!item || typeof item.value !== 'string' || item.value.length === 0) continue
      if (entries.has(item.value)) continue
      valid.push(item)
      // Reserve key immediately so duplicate descendants in the same subtree are ignored.
      entries.set(item.value, {
        node: item,
        parent,
        children: [],
        level,
        position: 0,
        setSize: 0,
        subtreeSize: 0,
      })
    }
    const keys: string[] = []
    const setSize = valid.length
    for (let i = 0; i < valid.length; i++) {
      const item = valid[i]!
      const entry = entries.get(item.value)!
      entry.position = i + 1
      entry.setSize = setSize
      allKeys.push(item.value)
      keys.push(item.value)
      if (item.children?.length) {
        entry.children = visitList(item.children, item.value, level + 1)
      }
      if (entry.children.length > 0) branchKeys.push(item.value)
      let subtree = 0
      for (const childKey of entry.children) {
        const child = entries.get(childKey)
        if (child) subtree += 1 + child.subtreeSize
      }
      entry.subtreeSize = subtree
    }
    return keys
  }

  roots.push(...visitList(items, undefined, 1))
  return { entries, roots, allKeys, branchKeys }
}

/** Find matching nodes and all ancestor keys needed to reveal them. */
export function filterOrgChart(index: OrgChartIndex, query: string): {
  matched: Set<string>
  revealed: Set<string>
  ancestorsToExpand: Set<string>
} {
  const normalized = foldSearchText(query).trim()
  const matched = new Set<string>()
  const revealed = new Set<string>()
  const ancestorsToExpand = new Set<string>()
  if (!normalized) return { matched, revealed, ancestorsToExpand }

  for (const key of index.allKeys) {
    const entry = index.entries.get(key)
    if (!entry) continue
    const { node } = entry
    const haystack = foldSearchText([node.label, node.title, node.department, node.subtitle, node.badge].filter(Boolean).join(' '))
    if (!haystack.includes(normalized)) continue
    matched.add(key)
    revealed.add(key)
    let parent = entry.parent
    while (parent) {
      revealed.add(parent)
      ancestorsToExpand.add(parent)
      parent = index.entries.get(parent)?.parent
    }
  }
  return { matched, revealed, ancestorsToExpand }
}

/** Children shown under an open node. A search leaves out others, except the reports of a person who matches. */
function shownChildren(
  keys: readonly string[],
  search: { matched: ReadonlySet<string>; revealed: ReadonlySet<string> } | undefined,
  underMatch: boolean,
): readonly string[] {
  return search && !underMatch ? keys.filter(key => search.revealed.has(key)) : keys
}

/** Flatten currently visible nodes in tree order for keyboard navigation. */
export function flattenVisibleOrgChart(
  index: OrgChartIndex,
  expanded: ReadonlySet<string>,
  search?: { matched: ReadonlySet<string>; revealed: ReadonlySet<string> },
): string[] {
  const visible: string[] = []
  const walk = (keys: readonly string[], underMatch: boolean) => {
    for (const key of shownChildren(keys, search, underMatch)) {
      visible.push(key)
      if (expanded.has(key)) walk(index.entries.get(key)!.children, underMatch || Boolean(search?.matched.has(key)))
    }
  }
  walk(index.roots, false)
  return visible
}

function defaultExpandedFor(index: OrgChartIndex): Set<string> {
  // Expand root level automatically; for smaller trees (< 40 nodes), expand depth 1 and 2.
  const maxAutoLevel = index.allKeys.length <= 40 ? 2 : 1
  const set = new Set<string>()
  for (const key of index.branchKeys) {
    const entry = index.entries.get(key)
    if (entry && entry.level <= maxAutoLevel) set.add(key)
  }
  return set
}

interface OrgChartSearch {
  matched: Set<string>
  revealed: Set<string>
  ancestorsToExpand: Set<string>
}

/** Renders and manages an interactive organization chart inside the element of an adapter. */
export class OrgChartController extends ViewController<OrgChartOptions> {
  private index: OrgChartIndex = { entries: new Map(), roots: [], allKeys: [], branchKeys: [] }
  private items: readonly OrgChartNode[] | undefined
  private ownExpanded: ReadonlySet<string> | undefined
  private ownSelected: readonly string[] | undefined
  private active: string | undefined
  /** Managers of the active person, nearest first. One of them takes focus when the person leaves the chart. */
  private managers: string[] = []
  private query = ''
  private search: OrgChartSearch | undefined
  /** Branches that a search opened and the person closed again. */
  private closedInSearch = new Set<string>()
  private readonly brokenImages = new Set<string>()
  private readonly typeahead = new CollectionTypeahead()

  private get labels(): OrgChartLabels { return orgChartLabels(this.options.labels, this.options.i18n) }
  private get mode(): OrgChartSelectionMode { return this.options.selectionMode ?? 'single' }

  private get expandedKeys(): ReadonlySet<string> {
    const { expandedKeys } = this.options
    return expandedKeys === undefined ? this.ownExpanded ?? new Set() : new Set(expandedKeys)
  }
  /** What is open on the screen, including branches that the search opened. */
  private get openKeys(): ReadonlySet<string> {
    if (!this.search) return this.expandedKeys
    const open = new Set([...this.expandedKeys, ...this.search.ancestorsToExpand])
    for (const key of this.closedInSearch) open.delete(key)
    return open
  }
  private get selectedKeys(): ReadonlySet<string> { return new Set(this.options.selectedKeys ?? this.ownSelected) }
  private get visibleKeys(): string[] { return flattenVisibleOrgChart(this.index, this.openKeys, this.search) }

  protected override adopt(root: HTMLElement) {
    this.query ||= root.querySelector<HTMLInputElement>('.org-chart-search-input')?.value ?? ''
  }

  protected listen(root: HTMLElement, signal: AbortSignal) {
    root.addEventListener('input', event => this.input(event), { signal })
    root.addEventListener('click', event => this.click(event), { signal })
    root.addEventListener('keydown', event => this.keydown(event), { signal })
    // `error` does not bubble.
    root.addEventListener('error', event => {
      const source = event.target instanceof HTMLImageElement ? event.target.getAttribute('src') : null
      if (source === null) return
      this.brokenImages.add(source)
      this.render()
    }, { capture: true, signal })
  }

  /** The owner may have changed the people in place. */
  override sync(): void {
    this.items = undefined
    super.sync()
  }

  protected override prepare() {
    const { items, defaultExpandedKeys, defaultSelectedKeys, searchable } = this.options
    if (items !== this.items) {
      this.items = items
      this.index = indexOrgChart(items ?? [])
    }
    // People may arrive after the first render, and the levels to open depend on them.
    if (!this.ownExpanded && defaultExpandedKeys) this.ownExpanded = new Set(defaultExpandedKeys)
    if (!this.ownExpanded && this.index.allKeys.length) this.ownExpanded = defaultExpandedFor(this.index)
    this.ownSelected ??= [...defaultSelectedKeys ?? []]
    this.search = searchable && this.query.trim() ? filterOrgChart(this.index, this.query) : undefined

    const visible = this.visibleKeys
    if (this.active === undefined || !visible.includes(this.active)) {
      this.active = this.managers.find(key => visible.includes(key)) ?? visible[0]
    }
    this.managers = []
    for (let key = this.active && this.index.entries.get(this.active)?.parent; key; key = this.index.entries.get(key)?.parent) this.managers.push(key)
  }

  protected override fallbackFocus(): HTMLElement | null {
    return this.active === undefined ? null : this.find('data-org-value', this.active)
  }

  private input(event: Event) {
    const field = event.target as HTMLInputElement
    if (!field.classList.contains('org-chart-search-input')) return
    this.setQuery(field.value)
  }

  private setQuery(query: string) {
    this.query = query
    this.closedInSearch.clear()
    this.announce(query.trim() ? this.labels.searchResults(filterOrgChart(this.index, query).matched.size) : '')
    this.render()
  }

  private setExpanded(keys: Iterable<string>) {
    const next = new Set(keys)
    if (this.options.expandedKeys === undefined) this.ownExpanded = next
    this.options.onExpandedChange?.([...next])
    this.render()
  }

  private toggle(key: string) {
    const entry = this.index.entries.get(key)
    if (this.options.disabled || !entry?.children.length) return
    const open = !this.openKeys.has(key)
    const keys = new Set(this.expandedKeys)
    if (open) keys.add(key)
    else keys.delete(key)
    if (this.search && !open) this.closedInSearch.add(key)
    else this.closedInSearch.delete(key)
    const { labels } = this
    this.announceOnce(() => this.openKeys.has(key) === open, open ? labels.expanded(entry.node.label) : labels.collapsed(entry.node.label))
    // A branch that only the search opened is not among the expanded keys, so closing it changes nothing for the owner.
    if (keys.size === this.expandedKeys.size) this.render()
    else this.setExpanded(keys)
  }

  private select(key: string) {
    const { options, labels, selectedKeys: current } = this
    const { node } = this.index.entries.get(key)!
    if (this.mode === 'none' || this.mode === 'single' && current.has(key)) return
    const add = !current.has(key)
    const next = this.mode === 'single' ? [key] : add ? [...current, key] : [...current].filter(other => other !== key)
    if (options.selectedKeys === undefined) this.ownSelected = next
    this.announceOnce(() => this.selectedKeys.has(key) === add, add ? labels.selected(node.label) : labels.deselected(node.label))
    options.onSelectionChange?.(next)
    this.render()
  }

  private activate(key: string) {
    const entry = this.index.entries.get(key)
    if (!entry || this.options.disabled || entry.node.disabled) return
    this.select(key)
    this.options.onAction?.(entry.node)
  }

  private focus(key: string | undefined) {
    if (key === undefined) return
    this.active = key
    this.render()
    this.find('data-org-value', key)?.focus()
  }

  private click(event: MouseEvent) {
    const button = eventElement(event, 'data-org-action')
    if (button?.dataset.orgAction === 'clear') {
      this.setQuery('')
      this.root!.querySelector<HTMLElement>('.org-chart-search-input')?.focus()
      return
    }
    if (button) {
      this.closedInSearch.clear()
      this.setExpanded(button.dataset.orgAction === 'expand-all' ? this.index.branchKeys : [])
      return
    }
    const key = eventElement(event, 'data-org-value')?.dataset.orgValue
    if (key === undefined || this.options.disabled) return
    this.typeahead.reset()
    this.focus(key)
    if (eventElement(event, 'data-org-toggle')) this.toggle(key)
    else this.activate(key)
  }

  private keydown(event: KeyboardEvent) {
    const key = eventElement(event, 'data-org-value')?.dataset.orgValue
    const entry = key === undefined ? undefined : this.index.entries.get(key)
    if (key === undefined || !entry || !isPlainKey(event)) return
    const visible = this.visibleKeys
    const position = visible.indexOf(key)
    const step = inlineArrowStep(event.key, this.root!)
    const open = entry.children.length > 0 && this.openKeys.has(key)
    if (event.key.length !== 1 || event.key === ' ' || event.key === '*') this.typeahead.reset()

    if (event.key === 'ArrowDown') this.focus(visible[position + 1])
    else if (event.key === 'ArrowUp') this.focus(visible[position - 1])
    else if (event.key === 'Home') this.focus(visible[0])
    else if (event.key === 'End') this.focus(visible.at(-1))
    else if (step === 1) {
      if (entry.children.length && !open) this.toggle(key)
      else if (open) this.focus(visible[position + 1])
    } else if (step === -1) {
      if (open) this.toggle(key)
      else this.focus(entry.parent)
    } else if (event.key === 'Enter' || event.key === ' ') {
      if (!event.repeat) this.activate(key)
    } else if (event.key === '*') {
      if (this.options.disabled) return
      const siblings = entry.parent === undefined ? this.index.roots : this.index.entries.get(entry.parent)!.children
      this.setExpanded([...this.expandedKeys, ...siblings.filter(sibling => this.index.entries.get(sibling)!.children.length)])
    } else if (event.key.length === 1) {
      const people = visible.map(value => ({ key: value, textValue: this.index.entries.get(value)!.node.label }))
      const match = this.typeahead.search(people, key, event.key)
      if (match === undefined) return
      this.focus(match)
    } else return
    event.preventDefault()
  }

  protected override rootAttributes() {
    const { options } = this
    return {
      ...this.rootName(options.label, this.labels.chart),
      'data-orientation': options.orientation ?? 'vertical',
      'data-disabled': options.disabled ? 'true' : undefined,
    }
  }

  protected content(): ViewContent {
    const { options, labels, index, search, mode } = this
    const { disabled } = options
    const open = this.openKeys
    const selected = this.selectedKeys

    const branch = (key: string, position: number, setSize: number, underMatch: boolean): ViewElement => {
      const { node, level, children: all } = index.entries.get(key)!
      const count = all.length
      const isOpen = count > 0 && open.has(key)
      const matches = underMatch || Boolean(search?.matched.has(key))
      const children = isOpen ? shownChildren(all, search, matches) : []
      const source = safeLink(node.avatar, ['data:', 'blob:'])?.href
      const image = source && !this.brokenImages.has(source) ? source : undefined
      const meta = [node.department, node.subtitle].filter(Boolean).join(' · ')
      return view('li', { key, class: 'org-chart-branch', role: 'none', 'data-expanded': isOpen },
        view('div', {
          class: 'org-chart-node',
          role: 'treeitem',
          // Without a name of its own, the person would be read together with the button inside.
          'aria-label': [node.label, node.title, node.department, node.subtitle, node.badge].filter(Boolean).join(', '),
          'aria-level': level,
          'aria-posinset': position,
          'aria-setsize': setSize,
          'aria-expanded': count ? isOpen : undefined,
          'aria-selected': mode === 'none' ? undefined : selected.has(key),
          'aria-disabled': disabled || node.disabled ? 'true' : undefined,
          tabindex: key === this.active ? 0 : -1,
          'data-org-value': key,
          'data-selected': mode !== 'none' && selected.has(key),
          'data-disabled': Boolean(disabled || node.disabled),
          'data-matched': Boolean(search?.matched.has(key)),
        },
        view('div', { class: 'org-chart-card-header' },
          view('span', { class: 'org-chart-avatar', 'aria-hidden': 'true' },
            image ? view('img', { src: image, alt: '' }) : shortInitials(node.label, node.initials)),
          view('div', { class: 'org-chart-info' },
            view('span', { class: 'org-chart-name' }, node.label),
            node.title && view('span', { class: 'org-chart-title' }, node.title),
            meta && view('span', { class: 'org-chart-meta' }, meta))),
        node.badge && view('span', { class: 'org-chart-badge' }, node.badge),
        count > 0 && view('button', {
          type: 'button',
          class: 'org-chart-toggle',
          tabindex: -1,
          disabled: Boolean(disabled),
          'aria-label': isOpen ? labels.collapse(node.label, count) : labels.expand(node.label, count),
          'data-org-toggle': key,
        }, `${isOpen ? '−' : '+'} ${labels.directReports(count)}`)),
        children.length > 0 && view('ul', { class: 'org-chart-children', role: 'group' },
          children.map((child, order) => branch(child, order + 1, children.length, matches))))
    }

    const roots = shownChildren(index.roots, search, false)
    const hasBranches = index.branchKeys.length > 0
    const action = (name: string, text: string) =>
      view('button', { type: 'button', class: 'org-chart-action', disabled: Boolean(disabled), 'data-org-action': name, key: name }, text)
    return [
      !options.hideToolbar && (options.searchable || hasBranches) && view('div', { class: 'org-chart-toolbar' },
        options.searchable && view('div', { class: 'org-chart-search' },
          view('input', {
            type: 'search', class: 'org-chart-search-input', placeholder: labels.searchPlaceholder, 'aria-label': labels.searchLabel,
            disabled: Boolean(disabled), value: this.query,
          }),
          this.query && view('button', {
            type: 'button', class: 'org-chart-clear', 'aria-label': labels.clearSearch, disabled: Boolean(disabled), 'data-org-action': 'clear',
          }, '×')),
        hasBranches && view('div', { class: 'org-chart-actions' }, action('expand-all', labels.expandAll), action('collapse-all', labels.collapseAll))),
      view('div', { class: 'org-chart-stage', 'data-orientation': options.orientation ?? 'vertical' },
        roots.length
          ? view('ul', { class: 'org-chart-tree', role: 'tree', ...this.name(options.label, labels.chart), 'aria-multiselectable': mode === 'multiple' ? 'true' : undefined },
            roots.map((key, order) => branch(key, order + 1, roots.length, false)))
          : view('p', { class: 'org-chart-empty' }, search ? labels.searchResults(0) : labels.empty)),
      view('p', { class: 'org-chart-status', role: 'status', 'aria-live': 'polite' }, this.status),
    ]
  }
}
