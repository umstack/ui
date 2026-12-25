import { inlineArrowStep } from './direction.js'
import { foldSearchText } from './search-text.js'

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
  avatar?: string
  initials?: string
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

const defaultLabels: OrgChartLabels = {
  chart: 'Organization chart',
  empty: 'No organization members',
  expand: (label, count) => `Expand ${label} (${count} ${count === 1 ? 'report' : 'reports'})`,
  collapse: (label, count) => `Collapse ${label} (${count} ${count === 1 ? 'report' : 'reports'})`,
  expandAll: 'Expand all',
  collapseAll: 'Collapse all',
  searchLabel: 'Search organization',
  searchPlaceholder: 'Search people or roles…',
  clearSearch: 'Clear search',
  directReports: count => (count === 1 ? '1 report' : `${count} reports`),
  searchResults: count => (count === 0 ? 'No matching members' : count === 1 ? '1 match found' : `${count} matches found`),
  expanded: label => `${label} expanded`,
  collapsed: label => `${label} collapsed`,
  selected: label => `${label} selected`,
  deselected: label => `${label} deselected`,
}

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

/** Flatten currently visible nodes in tree order for keyboard navigation. */
export function flattenVisibleOrgChart(
  index: OrgChartIndex,
  expanded: ReadonlySet<string>,
  revealed?: ReadonlySet<string>,
): string[] {
  const visible: string[] = []
  const walk = (keys: readonly string[]) => {
    for (const key of keys) {
      if (revealed && !revealed.has(key)) continue
      const entry = index.entries.get(key)
      if (!entry) continue
      visible.push(key)
      if (entry.children.length > 0 && expanded.has(key)) {
        walk(entry.children)
      }
    }
  }
  walk(index.roots)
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

function initialsFrom(label: string, explicit?: string): string {
  if (explicit) return explicit.slice(0, 3)
  const parts = label.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return `${parts[0]![0] ?? ''}${parts[1]![0] ?? ''}`.toUpperCase()
}

function safeImageUrl(src?: string): string | undefined {
  if (!src) return undefined
  const trimmed = src.trim()
  if (!trimmed) return undefined
  if (trimmed.startsWith('/') || trimmed.startsWith('./') || trimmed.startsWith('../')) return trimmed
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return trimmed
  } catch {
    return undefined
  }
  return undefined
}

/** Framework-independent controller that renders and manages an interactive organization chart. */
export class OrgChartController {
  private readonly root: HTMLElement
  private readonly readOptions: () => OrgChartOptions
  private connected = false
  private abort: AbortController | undefined
  private index: OrgChartIndex = { entries: new Map(), roots: [], allKeys: [], branchKeys: [] }
  private lastItems: readonly OrgChartNode[] | undefined
  private internalExpanded: Set<string> | undefined
  private internalSelected: string[] | undefined
  private activeKey: string | undefined
  private query = ''
  private announcement = ''

  private toolbar: HTMLDivElement | undefined
  private searchInput: HTMLInputElement | undefined
  private clearButton: HTMLButtonElement | undefined
  private expandAllButton: HTMLButtonElement | undefined
  private collapseAllButton: HTMLButtonElement | undefined
  private stage: HTMLDivElement | undefined
  private status: HTMLParagraphElement | undefined
  private nodeElements = new Map<string, HTMLDivElement>()

  constructor(root: HTMLElement, readOptions: () => OrgChartOptions) {
    this.root = root
    this.readOptions = readOptions
  }

  connect() {
    if (this.connected) return
    this.connected = true
    this.abort = new AbortController()
    this.buildShell()
    this.sync()
  }

  disconnect() {
    if (!this.connected) return
    this.connected = false
    this.abort?.abort()
    this.abort = undefined
    this.nodeElements.clear()
  }

  sync() {
    if (!this.connected) return
    const options = this.readOptions()
    if (options.items !== this.lastItems) {
      this.lastItems = options.items
      this.index = indexOrgChart(options.items ?? [])
      if (this.internalExpanded === undefined) {
        this.internalExpanded = options.defaultExpandedKeys
          ? new Set(options.defaultExpandedKeys)
          : defaultExpandedFor(this.index)
      }
      if (this.internalSelected === undefined) {
        this.internalSelected = [...(options.defaultSelectedKeys ?? [])]
      }
    }
    this.render(options)
  }

  private labels(options: OrgChartOptions): OrgChartLabels {
    return options.labels ? { ...defaultLabels, ...options.labels } : defaultLabels
  }

  private currentExpanded(options: OrgChartOptions): Set<string> {
    if (options.expandedKeys !== undefined) return new Set(options.expandedKeys)
    return this.internalExpanded ?? new Set()
  }

  private currentSelected(options: OrgChartOptions): Set<string> {
    if (options.selectedKeys !== undefined) return new Set(options.selectedKeys)
    return new Set(this.internalSelected ?? [])
  }

  private buildShell() {
    const signal = this.abort!.signal
    this.root.replaceChildren()

    const toolbar = document.createElement('div')
    toolbar.className = 'org-chart-toolbar'

    const searchWrap = document.createElement('div')
    searchWrap.className = 'org-chart-search'

    const searchInput = document.createElement('input')
    searchInput.type = 'search'
    searchInput.className = 'org-chart-search-input'
    searchInput.addEventListener('input', () => {
      this.query = searchInput.value
      const options = this.readOptions()
      const labels = this.labels(options)
      if (this.query.trim()) {
        const { matched } = filterOrgChart(this.index, this.query)
        this.announce(labels.searchResults(matched.size))
      } else {
        this.announce('')
      }
      this.render(options)
    }, { signal })

    const clearButton = document.createElement('button')
    clearButton.type = 'button'
    clearButton.className = 'org-chart-clear'
    clearButton.addEventListener('click', () => {
      this.query = ''
      searchInput.value = ''
      this.announce('')
      this.render(this.readOptions())
      searchInput.focus()
    }, { signal })

    searchWrap.append(searchInput, clearButton)

    const actions = document.createElement('div')
    actions.className = 'org-chart-actions'

    const expandAllButton = document.createElement('button')
    expandAllButton.type = 'button'
    expandAllButton.className = 'org-chart-action'
    expandAllButton.dataset.orgAction = 'expand-all'
    expandAllButton.addEventListener('click', () => this.setExpandedAll(true), { signal })

    const collapseAllButton = document.createElement('button')
    collapseAllButton.type = 'button'
    collapseAllButton.className = 'org-chart-action'
    collapseAllButton.dataset.orgAction = 'collapse-all'
    collapseAllButton.addEventListener('click', () => this.setExpandedAll(false), { signal })

    actions.append(expandAllButton, collapseAllButton)
    toolbar.append(searchWrap, actions)

    const stage = document.createElement('div')
    stage.className = 'org-chart-stage'
    stage.addEventListener('click', event => this.onStageClick(event), { signal })
    stage.addEventListener('keydown', event => this.onStageKeyDown(event), { signal })

    const status = document.createElement('p')
    status.className = 'org-chart-status'
    status.setAttribute('role', 'status')
    status.setAttribute('aria-live', 'polite')

    this.toolbar = toolbar
    this.searchInput = searchInput
    this.clearButton = clearButton
    this.expandAllButton = expandAllButton
    this.collapseAllButton = collapseAllButton
    this.stage = stage
    this.status = status
    this.root.append(toolbar, stage, status)
  }

  private announce(message: string) {
    this.announcement = message
    if (this.status) this.status.textContent = message
  }

  private setExpandedAll(expand: boolean) {
    const options = this.readOptions()
    if (options.disabled) return
    const next = expand ? [...this.index.branchKeys] : []
    if (options.expandedKeys === undefined) {
      this.internalExpanded = new Set(next)
    }
    options.onExpandedChange?.(next)
    this.render(options)
  }

  private toggleExpand(key: string, force?: boolean) {
    const options = this.readOptions()
    if (options.disabled) return
    const entry = this.index.entries.get(key)
    if (!entry || entry.children.length === 0 || entry.node.disabled) return
    const current = this.currentExpanded(options)
    const isOpen = current.has(key)
    const nextOpen = force ?? !isOpen
    if (nextOpen === isOpen) return
    const next = new Set(current)
    if (nextOpen) next.add(key)
    else next.delete(key)
    if (options.expandedKeys === undefined) {
      this.internalExpanded = next
    }
    const labels = this.labels(options)
    this.announce(nextOpen ? labels.expanded(entry.node.label) : labels.collapsed(entry.node.label))
    options.onExpandedChange?.([...next])
    this.render(options)
    this.focusKey(key)
  }

  private toggleSelect(key: string) {
    const options = this.readOptions()
    const mode = options.selectionMode ?? 'single'
    if (options.disabled || mode === 'none') return
    const entry = this.index.entries.get(key)
    if (!entry || entry.node.disabled) return

    const current = this.currentSelected(options)
    let next: string[]
    let wasSelected = current.has(key)
    if (mode === 'single') {
      next = [key]
      wasSelected = false
    } else {
      const nextSet = new Set(current)
      if (wasSelected) nextSet.delete(key)
      else nextSet.add(key)
      next = [...nextSet]
    }

    if (options.selectedKeys === undefined) {
      this.internalSelected = next
    }
    const labels = this.labels(options)
    this.announce(wasSelected ? labels.deselected(entry.node.label) : labels.selected(entry.node.label))
    options.onSelectionChange?.(next)
    this.render(options)
    this.focusKey(key)
  }

  private onStageClick(event: MouseEvent) {
    const target = event.target as HTMLElement | null
    if (!target) return
    const toggle = target.closest<HTMLButtonElement>('[data-org-toggle]')
    if (toggle) {
      const key = toggle.dataset.orgToggle
      if (key) {
        this.activeKey = key
        this.toggleExpand(key)
      }
      return
    }
    const card = target.closest<HTMLDivElement>('[data-org-value]')
    if (!card) return
    const key = card.dataset.orgValue
    if (!key) return
    const options = this.readOptions()
    const entry = this.index.entries.get(key)
    if (!entry || options.disabled || entry.node.disabled) return
    this.activeKey = key
    this.toggleSelect(key)
    options.onAction?.(entry.node)
  }

  private onStageKeyDown(event: KeyboardEvent) {
    const target = event.target as HTMLElement | null
    const card = target?.closest<HTMLDivElement>('[data-org-value]')
    if (!card) return
    const key = card.dataset.orgValue
    if (!key) return
    const options = this.readOptions()
    const entry = this.index.entries.get(key)
    if (!entry) return

    const filterState = this.query.trim() ? filterOrgChart(this.index, this.query) : undefined
    const expanded = this.effectiveExpanded(options, filterState)
    const visible = flattenVisibleOrgChart(this.index, expanded, filterState?.revealed)
    const currentIndex = visible.indexOf(key)
    if (currentIndex === -1) return

    const inlineStep = inlineArrowStep(event.key, this.root)

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      const next = visible[currentIndex + 1]
      if (next) this.moveFocus(next)
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      const prev = visible[currentIndex - 1]
      if (prev) this.moveFocus(prev)
      return
    }
    if (inlineStep === 1) {
      event.preventDefault()
      if (entry.children.length > 0) {
        if (!expanded.has(key)) {
          this.toggleExpand(key, true)
        } else {
          const firstChild = entry.children.find(child => !filterState || filterState.revealed.has(child))
          if (firstChild) this.moveFocus(firstChild)
        }
      } else {
        const next = visible[currentIndex + 1]
        if (next) this.moveFocus(next)
      }
      return
    }
    if (inlineStep === -1) {
      event.preventDefault()
      if (entry.children.length > 0 && expanded.has(key)) {
        this.toggleExpand(key, false)
      } else if (entry.parent) {
        this.moveFocus(entry.parent)
      }
      return
    }
    if (event.key === 'Home') {
      event.preventDefault()
      const first = visible[0]
      if (first) this.moveFocus(first)
      return
    }
    if (event.key === 'End') {
      event.preventDefault()
      const last = visible[visible.length - 1]
      if (last) this.moveFocus(last)
      return
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (!options.disabled && !entry.node.disabled) {
        this.toggleSelect(key)
        if (event.key === 'Enter') options.onAction?.(entry.node)
      }
      return
    }
    if (event.key === '*' && !options.disabled) {
      event.preventDefault()
      const siblings = entry.parent ? (this.index.entries.get(entry.parent)?.children ?? []) : this.index.roots
      const next = new Set(this.currentExpanded(options))
      for (const sibling of siblings) {
        const siblingEntry = this.index.entries.get(sibling)
        if (siblingEntry && siblingEntry.children.length > 0 && !siblingEntry.node.disabled) {
          next.add(sibling)
        }
      }
      if (options.expandedKeys === undefined) this.internalExpanded = next
      options.onExpandedChange?.([...next])
      this.render(options)
      this.focusKey(key)
    }
  }

  private moveFocus(key: string) {
    this.activeKey = key
    for (const [k, node] of this.nodeElements) {
      node.tabIndex = k === key ? 0 : -1
    }
    this.focusKey(key)
  }

  private focusKey(key: string) {
    const el = this.nodeElements.get(key)
    if (el && document.activeElement !== el) el.focus()
  }

  private effectiveExpanded(
    options: OrgChartOptions,
    filterState?: { ancestorsToExpand: Set<string> },
  ): Set<string> {
    const base = this.currentExpanded(options)
    if (!filterState || filterState.ancestorsToExpand.size === 0) return base
    const merged = new Set(base)
    for (const key of filterState.ancestorsToExpand) merged.add(key)
    return merged
  }

  private render(options: OrgChartOptions) {
    const labels = this.labels(options)
    const orientation = options.orientation ?? 'vertical'
    const mode = options.selectionMode ?? 'single'
    const hasSearch = Boolean(options.searchable)
    const showToolbar = !options.hideToolbar && (hasSearch || this.index.branchKeys.length > 0)

    this.root.dataset.orientation = orientation
    if (options.disabled) this.root.dataset.disabled = 'true'
    else delete this.root.dataset.disabled
    const ariaLabel = options.label ?? this.root.getAttribute('aria-label') ?? labels.chart
    if (!this.root.hasAttribute('aria-labelledby')) {
      this.root.setAttribute('aria-label', ariaLabel)
    }

    if (this.toolbar) {
      this.toolbar.hidden = !showToolbar
    }
    if (this.searchInput && this.clearButton) {
      const searchWrap = this.searchInput.parentElement!
      searchWrap.hidden = !hasSearch
      this.searchInput.placeholder = labels.searchPlaceholder
      this.searchInput.setAttribute('aria-label', labels.searchLabel)
      this.searchInput.disabled = Boolean(options.disabled)
      if (this.searchInput.value !== this.query) this.searchInput.value = this.query
      this.clearButton.textContent = '×'
      this.clearButton.setAttribute('aria-label', labels.clearSearch)
      this.clearButton.hidden = this.query.length === 0
      this.clearButton.disabled = Boolean(options.disabled)
    }
    if (this.expandAllButton && this.collapseAllButton) {
      const hasBranches = this.index.branchKeys.length > 0
      this.expandAllButton.hidden = !hasBranches
      this.collapseAllButton.hidden = !hasBranches
      this.expandAllButton.textContent = labels.expandAll
      this.collapseAllButton.textContent = labels.collapseAll
      this.expandAllButton.disabled = Boolean(options.disabled)
      this.collapseAllButton.disabled = Boolean(options.disabled)
    }

    const stage = this.stage!
    stage.dataset.orientation = orientation
    const focusedKey = (document.activeElement as HTMLElement | null)?.closest?.<HTMLElement>('[data-org-value]')?.dataset.orgValue

    const filterState = hasSearch && this.query.trim() ? filterOrgChart(this.index, this.query) : undefined
    const expanded = this.effectiveExpanded(options, filterState)
    const selected = this.currentSelected(options)
    const visible = flattenVisibleOrgChart(this.index, expanded, filterState?.revealed)

    if (!this.activeKey || !visible.includes(this.activeKey)) {
      this.activeKey = visible[0]
    }

    this.nodeElements.clear()
    stage.replaceChildren()

    if (visible.length === 0) {
      const empty = document.createElement('p')
      empty.className = 'org-chart-empty'
      empty.textContent = filterState ? labels.searchResults(0) : labels.empty
      stage.append(empty)
      return
    }

    const tree = document.createElement('ul')
    tree.className = 'org-chart-tree'
    tree.setAttribute('role', 'tree')
    tree.setAttribute('aria-label', ariaLabel)
    if (mode === 'multiple') tree.setAttribute('aria-multiselectable', 'true')

    const renderBranch = (key: string): HTMLLIElement | null => {
      if (filterState && !filterState.revealed.has(key)) return null
      const entry = this.index.entries.get(key)
      if (!entry) return null
      const { node } = entry
      const isDisabled = Boolean(options.disabled || node.disabled)
      const isExpandable = entry.children.length > 0
      const isExpanded = isExpandable && expanded.has(key)
      const isSelected = mode !== 'none' && selected.has(key)
      const isMatched = Boolean(filterState?.matched.has(key))

      const li = document.createElement('li')
      li.className = 'org-chart-branch'
      li.setAttribute('role', 'none')
      if (isExpanded) li.dataset.expanded = 'true'

      const card = document.createElement('div')
      card.className = 'org-chart-node'
      card.setAttribute('role', 'treeitem')
      card.setAttribute('aria-level', String(entry.level))
      card.setAttribute('aria-posinset', String(entry.position))
      card.setAttribute('aria-setsize', String(entry.setSize))
      if (isExpandable) card.setAttribute('aria-expanded', String(isExpanded))
      if (mode !== 'none') card.setAttribute('aria-selected', String(isSelected))
      if (isDisabled) card.setAttribute('aria-disabled', 'true')
      card.tabIndex = key === this.activeKey ? 0 : -1
      card.dataset.orgValue = key
      if (isSelected) card.dataset.selected = 'true'
      if (isDisabled) card.dataset.disabled = 'true'
      if (isMatched) card.dataset.matched = 'true'

      const header = document.createElement('div')
      header.className = 'org-chart-card-header'

      const avatarWrap = document.createElement('span')
      avatarWrap.className = 'org-chart-avatar'
      avatarWrap.setAttribute('aria-hidden', 'true')
      const safeAvatar = safeImageUrl(node.avatar)
      if (safeAvatar) {
        const img = document.createElement('img')
        img.src = safeAvatar
        img.alt = ''
        avatarWrap.append(img)
      } else {
        avatarWrap.textContent = initialsFrom(node.label, node.initials)
      }

      const info = document.createElement('div')
      info.className = 'org-chart-info'

      const nameEl = document.createElement('span')
      nameEl.className = 'org-chart-name'
      nameEl.textContent = node.label
      info.append(nameEl)

      if (node.title) {
        const titleEl = document.createElement('span')
        titleEl.className = 'org-chart-title'
        titleEl.textContent = node.title
        info.append(titleEl)
      }

      if (node.department || node.subtitle) {
        const metaEl = document.createElement('span')
        metaEl.className = 'org-chart-meta'
        metaEl.textContent = [node.department, node.subtitle].filter(Boolean).join(' · ')
        info.append(metaEl)
      }

      header.append(avatarWrap, info)
      card.append(header)

      if (node.badge) {
        const badgeEl = document.createElement('span')
        badgeEl.className = 'org-chart-badge'
        badgeEl.textContent = node.badge
        card.append(badgeEl)
      }

      if (isExpandable) {
        const toggle = document.createElement('button')
        toggle.type = 'button'
        toggle.className = 'org-chart-toggle'
        toggle.tabIndex = -1
        toggle.dataset.orgToggle = key
        toggle.disabled = isDisabled
        toggle.setAttribute('aria-label', isExpanded ? labels.collapse(node.label, entry.children.length) : labels.expand(node.label, entry.children.length))
        toggle.textContent = `${isExpanded ? '−' : '+'} ${labels.directReports(entry.children.length)}`
        card.append(toggle)
      }

      this.nodeElements.set(key, card)
      li.append(card)

      if (isExpanded) {
        const childUl = document.createElement('ul')
        childUl.className = 'org-chart-children'
        childUl.setAttribute('role', 'group')
        for (const childKey of entry.children) {
          const childBranch = renderBranch(childKey)
          if (childBranch) childUl.append(childBranch)
        }
        if (childUl.childElementCount > 0) li.append(childUl)
      }

      return li
    }

    for (const rootKey of this.index.roots) {
      const branch = renderBranch(rootKey)
      if (branch) tree.append(branch)
    }

    stage.append(tree)
    if (this.status && this.status.textContent !== this.announcement) {
      this.status.textContent = this.announcement
    }
    if (focusedKey && this.nodeElements.has(focusedKey)) {
      this.focusKey(focusedKey)
    }
  }
}
