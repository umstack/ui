export type ComparisonCellStatus = 'included' | 'excluded' | 'partial' | 'neutral'

export interface ComparisonCellObject {
  label?: string
  status?: ComparisonCellStatus
  note?: string
}

export type ComparisonCellValue = boolean | string | number | null | undefined | ComparisonCellObject

export interface ComparisonColumn {
  key: string
  label: string
  subtitle?: string
  price?: string
  badge?: string
  highlighted?: boolean
  actionLabel?: string
  disabled?: boolean
}

export interface ComparisonRow {
  key: string
  label: string
  description?: string
  group?: string
  values: Record<string, ComparisonCellValue>
}

export interface ComparisonTableLabels {
  table: string
  featureColumn: string
  differencesOnly: string
  included: string
  notIncluded: string
  partial: string
  empty: string
  noDifferences: string
  summary: (visible: number, total: number) => string
  toggleGroup: (group: string, expanded: boolean) => string
  differencesAnnouncement: (onlyDifferences: boolean, visible: number) => string
}

export interface ComparisonTableOptions {
  columns: readonly ComparisonColumn[]
  rows: readonly ComparisonRow[]
  label?: string
  differencesOnly?: boolean
  defaultDifferencesOnly?: boolean
  highlightedColumn?: string
  stickyHeader?: boolean
  hideToolbar?: boolean
  collapsibleGroups?: boolean
  labels?: Partial<ComparisonTableLabels>
  onDifferencesOnlyChange?: (differencesOnly: boolean) => void
  onColumnAction?: (columnKey: string, column: ComparisonColumn) => void
}

export interface NormalizedComparisonCell {
  text: string
  status: ComparisonCellStatus
  symbol: string
  note?: string
  comparableKey: string
}

export interface ComparisonRowView {
  row: ComparisonRow
  cells: NormalizedComparisonCell[]
  differs: boolean
}

export interface ComparisonGroupView {
  name: string | undefined
  rows: ComparisonRowView[]
}

export interface ComparisonModel {
  groups: ComparisonGroupView[]
  totalRows: number
  visibleRows: number
  differingRows: number
}

const defaultLabels: ComparisonTableLabels = {
  table: 'Comparison table',
  featureColumn: 'Feature',
  differencesOnly: 'Differences only',
  included: 'Included',
  notIncluded: 'Not included',
  partial: 'Partial',
  empty: 'No features to compare',
  noDifferences: 'All compared plans have identical values.',
  summary: (visible, total) => `${visible} of ${total} ${total === 1 ? 'feature' : 'features'}`,
  toggleGroup: (group, expanded) => `${expanded ? 'Collapse' : 'Expand'} ${group}`,
  differencesAnnouncement: (only, visible) =>
    only ? `Showing differences only: ${visible} ${visible === 1 ? 'feature' : 'features'}` : `Showing all ${visible} ${visible === 1 ? 'feature' : 'features'}`,
}

/** Normalize a raw cell value into accessible text, status, symbol, and equality key. */
export function normalizeComparisonCell(
  value: ComparisonCellValue,
  labels: ComparisonTableLabels = defaultLabels,
): NormalizedComparisonCell {
  if (value === true) {
    return { text: labels.included, status: 'included', symbol: '✓', comparableKey: 'bool:true' }
  }
  if (value === false) {
    return { text: labels.notIncluded, status: 'excluded', symbol: '−', comparableKey: 'bool:false' }
  }
  if (value === null || value === undefined || value === '') {
    return { text: '—', status: 'neutral', symbol: '', comparableKey: 'empty' }
  }
  if (typeof value === 'string' || typeof value === 'number') {
    const text = String(value)
    return { text, status: 'neutral', symbol: '', comparableKey: `val:${text}` }
  }
  const status: ComparisonCellStatus = value.status ?? 'neutral'
  const symbol = status === 'included' ? '✓' : status === 'excluded' ? '−' : status === 'partial' ? '◐' : ''
  const text = value.label ?? (status === 'included' ? labels.included : status === 'excluded' ? labels.notIncluded : status === 'partial' ? labels.partial : '—')
  return {
    text,
    status,
    symbol,
    note: value.note,
    comparableKey: `obj:${status}:${text}:${value.note ?? ''}`,
  }
}

/** Build grouped comparison rows and detect differing rows in O(R * C). */
export function buildComparisonModel(
  columns: readonly ComparisonColumn[],
  rows: readonly ComparisonRow[],
  options: { differencesOnly?: boolean; labels?: ComparisonTableLabels } = {},
): ComparisonModel {
  const labels = options.labels ?? defaultLabels
  const onlyDiffs = Boolean(options.differencesOnly)
  const groupOrder: (string | undefined)[] = []
  const groupMap = new Map<string | undefined, ComparisonRowView[]>()

  let totalRows = 0
  let differingRows = 0
  let visibleRows = 0

  for (const row of rows) {
    if (!row || typeof row.key !== 'string') continue
    totalRows++
    const cells: NormalizedComparisonCell[] = []
    let firstKey: string | undefined
    let differs = false
    for (let i = 0; i < columns.length; i++) {
      const col = columns[i]!
      const normalized = normalizeComparisonCell(row.values?.[col.key], labels)
      cells.push(normalized)
      if (i === 0) firstKey = normalized.comparableKey
      else if (normalized.comparableKey !== firstKey) differs = true
    }
    if (differs) differingRows++
    if (onlyDiffs && !differs) continue
    visibleRows++
    const groupKey = row.group || undefined
    let list = groupMap.get(groupKey)
    if (!list) {
      list = []
      groupMap.set(groupKey, list)
      groupOrder.push(groupKey)
    }
    list.push({ row, cells, differs })
  }

  const groups: ComparisonGroupView[] = groupOrder.map(name => ({
    name,
    rows: groupMap.get(name)!,
  }))

  return { groups, totalRows, visibleRows, differingRows }
}

/** Framework-independent controller rendering an accessible side-by-side comparison table. */
export class ComparisonTableController {
  private readonly root: HTMLElement
  private readonly readOptions: () => ComparisonTableOptions
  private connected = false
  private abort: AbortController | undefined
  private internalDiffOnly: boolean | undefined
  private collapsedGroups = new Set<string>()
  private announcement = ''

  private toolbarEl: HTMLDivElement | undefined
  private summaryEl: HTMLParagraphElement | undefined
  private diffButton: HTMLButtonElement | undefined
  private bodyHost: HTMLDivElement | undefined
  private statusEl: HTMLParagraphElement | undefined

  constructor(root: HTMLElement, readOptions: () => ComparisonTableOptions) {
    this.root = root
    this.readOptions = readOptions
  }

  connect() {
    if (this.connected) return
    this.connected = true
    this.abort = new AbortController()
    const options = this.readOptions()
    if (this.internalDiffOnly === undefined) {
      this.internalDiffOnly = Boolean(options.defaultDifferencesOnly)
    }
    this.buildShell()
    this.sync()
  }

  disconnect() {
    if (!this.connected) return
    this.connected = false
    this.abort?.abort()
    this.abort = undefined
  }

  sync() {
    if (!this.connected) return
    this.render(this.readOptions())
  }

  private labels(options: ComparisonTableOptions): ComparisonTableLabels {
    return options.labels ? { ...defaultLabels, ...options.labels } : defaultLabels
  }

  private currentDiffOnly(options: ComparisonTableOptions): boolean {
    if (options.differencesOnly !== undefined) return options.differencesOnly
    return Boolean(this.internalDiffOnly)
  }

  private buildShell() {
    const signal = this.abort!.signal
    this.root.replaceChildren()

    const toolbar = document.createElement('div')
    toolbar.className = 'comparison-table-toolbar'

    const summary = document.createElement('p')
    summary.className = 'comparison-table-summary'

    const diffButton = document.createElement('button')
    diffButton.type = 'button'
    diffButton.className = 'comparison-table-diff-toggle'
    diffButton.dataset.comparisonDiffToggle = 'true'
    diffButton.addEventListener('click', () => this.toggleDifferences(), { signal })

    toolbar.append(summary, diffButton)

    const bodyHost = document.createElement('div')
    bodyHost.className = 'comparison-table-wrapper'
    bodyHost.addEventListener('click', event => this.onTableClick(event), { signal })

    const status = document.createElement('p')
    status.className = 'comparison-table-status'
    status.setAttribute('role', 'status')
    status.setAttribute('aria-live', 'polite')

    this.toolbarEl = toolbar
    this.summaryEl = summary
    this.diffButton = diffButton
    this.bodyHost = bodyHost
    this.statusEl = status
    this.root.append(toolbar, bodyHost, status)
  }

  private announce(message: string) {
    this.announcement = message
    if (this.statusEl) this.statusEl.textContent = message
  }

  private toggleDifferences() {
    const options = this.readOptions()
    const next = !this.currentDiffOnly(options)
    if (options.differencesOnly === undefined) {
      this.internalDiffOnly = next
    }
    const labels = this.labels(options)
    const model = buildComparisonModel(options.columns ?? [], options.rows ?? [], { differencesOnly: next, labels })
    this.announce(labels.differencesAnnouncement(next, model.visibleRows))
    options.onDifferencesOnlyChange?.(next)
    this.render(options)
  }

  private onTableClick(event: MouseEvent) {
    const target = event.target as HTMLElement | null
    if (!target) return
    const actionBtn = target.closest<HTMLButtonElement>('[data-comparison-action]')
    if (actionBtn) {
      const key = actionBtn.dataset.comparisonAction
      const options = this.readOptions()
      const column = (options.columns ?? []).find(c => c.key === key)
      if (column && !column.disabled) {
        options.onColumnAction?.(column.key, column)
      }
      return
    }
    const groupBtn = target.closest<HTMLButtonElement>('[data-comparison-group]')
    if (groupBtn) {
      const name = groupBtn.dataset.comparisonGroup
      if (name) {
        if (this.collapsedGroups.has(name)) this.collapsedGroups.delete(name)
        else this.collapsedGroups.add(name)
        this.render(this.readOptions())
        const nextBtn = this.bodyHost?.querySelector<HTMLButtonElement>(`[data-comparison-group="${CSS.escape(name)}"]`)
        nextBtn?.focus()
      }
    }
  }

  private render(options: ComparisonTableOptions) {
    const labels = this.labels(options)
    const columns = options.columns ?? []
    const rows = options.rows ?? []
    const diffOnly = this.currentDiffOnly(options)
    const stickyHeader = options.stickyHeader ?? true
    const model = buildComparisonModel(columns, rows, { differencesOnly: diffOnly, labels })

    if (stickyHeader) this.root.dataset.stickyHeader = 'true'
    else delete this.root.dataset.stickyHeader
    if (diffOnly) this.root.dataset.differencesOnly = 'true'
    else delete this.root.dataset.differencesOnly

    const ariaLabel = options.label ?? this.root.getAttribute('aria-label') ?? labels.table
    if (!this.root.hasAttribute('aria-labelledby')) {
      this.root.setAttribute('aria-label', ariaLabel)
    }

    if (this.toolbarEl) {
      this.toolbarEl.hidden = Boolean(options.hideToolbar) || columns.length === 0
    }
    if (this.summaryEl) {
      this.summaryEl.textContent = labels.summary(model.visibleRows, model.totalRows)
    }
    if (this.diffButton) {
      this.diffButton.textContent = labels.differencesOnly
      this.diffButton.setAttribute('aria-pressed', String(diffOnly))
      this.diffButton.hidden = columns.length < 2
    }

    const bodyHost = this.bodyHost!
    bodyHost.replaceChildren()

    if (columns.length === 0 || rows.length === 0) {
      const empty = document.createElement('p')
      empty.className = 'comparison-table-empty'
      empty.textContent = labels.empty
      bodyHost.append(empty)
      return
    }

    if (model.visibleRows === 0) {
      const empty = document.createElement('p')
      empty.className = 'comparison-table-empty'
      empty.textContent = labels.noDifferences
      bodyHost.append(empty)
      return
    }

    const table = document.createElement('table')
    table.className = 'comparison-table-grid'
    table.setAttribute('aria-label', ariaLabel)

    const thead = document.createElement('thead')
    thead.className = 'comparison-table-head'
    const headRow = document.createElement('tr')

    const featureTh = document.createElement('th')
    featureTh.scope = 'col'
    featureTh.className = 'comparison-table-th comparison-table-feature-col'
    featureTh.textContent = labels.featureColumn
    headRow.append(featureTh)

    for (const column of columns) {
      const th = document.createElement('th')
      th.scope = 'col'
      th.className = 'comparison-table-th'
      th.dataset.columnKey = column.key
      const isHighlighted = options.highlightedColumn ? options.highlightedColumn === column.key : Boolean(column.highlighted)
      if (isHighlighted) th.dataset.highlighted = 'true'

      const headInner = document.createElement('div')
      headInner.className = 'comparison-table-col-header'

      const titleRow = document.createElement('div')
      titleRow.className = 'comparison-table-col-title-row'
      const title = document.createElement('span')
      title.className = 'comparison-table-col-title'
      title.textContent = column.label
      titleRow.append(title)

      if (column.badge) {
        const badge = document.createElement('span')
        badge.className = 'comparison-table-badge'
        badge.textContent = column.badge
        titleRow.append(badge)
      }
      headInner.append(titleRow)

      if (column.price) {
        const price = document.createElement('span')
        price.className = 'comparison-table-price'
        price.textContent = column.price
        headInner.append(price)
      }

      if (column.subtitle) {
        const sub = document.createElement('span')
        sub.className = 'comparison-table-subtitle'
        sub.textContent = column.subtitle
        headInner.append(sub)
      }

      if (column.actionLabel) {
        const btn = document.createElement('button')
        btn.type = 'button'
        btn.className = 'comparison-table-cta'
        btn.dataset.comparisonAction = column.key
        btn.disabled = Boolean(column.disabled)
        btn.textContent = column.actionLabel
        headInner.append(btn)
      }

      th.append(headInner)
      headRow.append(th)
    }

    thead.append(headRow)
    table.append(thead)

    const tbody = document.createElement('tbody')
    tbody.className = 'comparison-table-body'

    for (const group of model.groups) {
      const isCollapsed = Boolean(group.name && options.collapsibleGroups && this.collapsedGroups.has(group.name))
      if (group.name) {
        const groupTr = document.createElement('tr')
        groupTr.className = 'comparison-table-group-row'
        const groupTh = document.createElement('th')
        groupTh.scope = 'colgroup'
        groupTh.colSpan = columns.length + 1
        groupTh.className = 'comparison-table-group-cell'
        if (options.collapsibleGroups) {
          const btn = document.createElement('button')
          btn.type = 'button'
          btn.className = 'comparison-table-group-toggle'
          btn.dataset.comparisonGroup = group.name
          btn.setAttribute('aria-expanded', String(!isCollapsed))
          btn.setAttribute('aria-label', labels.toggleGroup(group.name, !isCollapsed))
          btn.textContent = `${isCollapsed ? '+' : '−'} ${group.name}`
          groupTh.append(btn)
        } else {
          groupTh.textContent = group.name
        }
        groupTr.append(groupTh)
        tbody.append(groupTr)
      }

      if (isCollapsed) continue

      for (const item of group.rows) {
        const tr = document.createElement('tr')
        tr.className = 'comparison-table-row'
        tr.dataset.rowKey = item.row.key
        if (item.differs) tr.dataset.differs = 'true'

        const rowTh = document.createElement('th')
        rowTh.scope = 'row'
        rowTh.className = 'comparison-table-feature-cell'

        const nameSpan = document.createElement('span')
        nameSpan.className = 'comparison-table-feature-name'
        nameSpan.textContent = item.row.label
        rowTh.append(nameSpan)

        if (item.row.description) {
          const descSpan = document.createElement('span')
          descSpan.className = 'comparison-table-feature-desc'
          descSpan.textContent = item.row.description
          rowTh.append(descSpan)
        }
        tr.append(rowTh)

        item.cells.forEach((cell, colIndex) => {
          const column = columns[colIndex]!
          const td = document.createElement('td')
          td.className = 'comparison-table-cell'
          td.dataset.status = cell.status
          const isHighlighted = options.highlightedColumn ? options.highlightedColumn === column.key : Boolean(column.highlighted)
          if (isHighlighted) td.dataset.highlighted = 'true'

          const valueWrap = document.createElement('span')
          valueWrap.className = 'comparison-table-value'
          if (cell.symbol) {
            const sym = document.createElement('span')
            sym.className = 'comparison-table-symbol'
            sym.setAttribute('aria-hidden', 'true')
            sym.textContent = cell.symbol
            valueWrap.append(sym)
          }
          const txt = document.createElement('span')
          txt.textContent = cell.text
          valueWrap.append(txt)
          td.append(valueWrap)

          if (cell.note) {
            const note = document.createElement('span')
            note.className = 'comparison-table-note'
            note.textContent = cell.note
            td.append(note)
          }

          tr.append(td)
        })

        tbody.append(tr)
      }
    }

    table.append(tbody)
    bodyHost.append(table)

    if (this.statusEl && this.statusEl.textContent !== this.announcement) {
      this.statusEl.textContent = this.announcement
    }
  }
}
