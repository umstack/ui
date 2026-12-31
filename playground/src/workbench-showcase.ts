import type { UmCheckbox, UmPagination, UmSearchInput, UmSelect } from '@umstack/web'

type RecordStatus = 'active' | 'draft' | 'archived'

interface WorkbenchRecord {
  readonly id: string
  readonly name: string
  readonly owner: string
  readonly department: string
  status: RecordStatus
  readonly updated: string
}

const INITIAL_RECORDS: readonly WorkbenchRecord[] = [
  { id: 'rec-01', name: 'Algorithms & Data Structures', owner: 'Olena Koval', department: 'Computer Science', status: 'active', updated: '2026-09-14' },
  { id: 'rec-02', name: 'Linear Algebra II', owner: 'Taras Bondar', department: 'Mathematics', status: 'active', updated: '2026-09-12' },
  { id: 'rec-03', name: 'Human-Computer Interaction', owner: 'Iryna Savchenko', department: 'Design', status: 'draft', updated: '2026-09-11' },
  { id: 'rec-04', name: 'Distributed Systems Lab', owner: 'Dmytro Melnyk', department: 'Computer Science', status: 'active', updated: '2026-09-10' },
  { id: 'rec-05', name: 'Applied Econometrics', owner: 'Kateryna Lysenko', department: 'Economics', status: 'draft', updated: '2026-09-09' },
  { id: 'rec-06', name: 'Database Internals', owner: 'Olena Koval', department: 'Computer Science', status: 'active', updated: '2026-09-08' },
  { id: 'rec-07', name: 'Statistical Mechanics', owner: 'Andrii Petrenko', department: 'Physics', status: 'archived', updated: '2026-08-29' },
  { id: 'rec-08', name: 'Technical Writing Studio', owner: 'Sofiia Tkachenko', department: 'Humanities', status: 'active', updated: '2026-08-27' },
  { id: 'rec-09', name: 'Compiler Construction', owner: 'Dmytro Melnyk', department: 'Computer Science', status: 'draft', updated: '2026-08-25' },
  { id: 'rec-10', name: 'Organic Chemistry Seminar', owner: 'Nazar Kravets', department: 'Chemistry', status: 'archived', updated: '2026-08-20' },
  { id: 'rec-11', name: 'Discrete Optimization', owner: 'Taras Bondar', department: 'Mathematics', status: 'active', updated: '2026-08-18' },
  { id: 'rec-12', name: 'Information Security Basics', owner: 'Iryna Savchenko', department: 'Computer Science', status: 'active', updated: '2026-08-15' },
]

const STATUS_OPTIONS = JSON.stringify([
  { value: 'all', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'draft', label: 'Draft' },
  { value: 'archived', label: 'Archived' },
])

const PAGE_SIZE = 4

function statusLabel(status: RecordStatus): string {
  if (status === 'active') return 'Active'
  if (status === 'draft') return 'Draft'
  return 'Archived'
}

/** Interactive Data Management Workbench combining search, status filter, row selection, bulk archive, pagination, and empty state. */
export function workbenchShowcasePreview(container: HTMLElement): () => void {
  const records: WorkbenchRecord[] = INITIAL_RECORDS.map(record => ({ ...record }))
  const selectedIds = new Set<string>()
  let searchQuery = ''
  let statusFilter: 'all' | RecordStatus = 'all'
  let currentPage = 1

  container.innerHTML = `
    <section
      data-testid="data-workbench"
      style="inline-size:100%;min-inline-size:0;display:grid;gap:1rem;box-sizing:border-box"
    >
      <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:0.75rem;flex-wrap:wrap">
        <div style="display:flex;gap:0.75rem;flex-wrap:wrap;flex:1 1 24rem;min-inline-size:0">
          <div style="flex:1 1 14rem;min-inline-size:0">
            <um-search-input
              data-workbench-search
              label="Search catalog records"
              placeholder="Filter by course, owner, or department"
              variant="bordered"
              debounce-ms="0"
            ></um-search-input>
          </div>
          <div style="flex:0 1 12rem;min-inline-size:10rem">
            <um-select
              data-workbench-status
              label="Status"
              variant="bordered"
              value="all"
              options='${STATUS_OPTIONS}'
            ></um-select>
          </div>
        </div>

        <div style="display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap">
          <um-badge data-selection-badge content="0" color="primary" variant="solid" invisible>
            <um-button
              data-action="archive-selected"
              type="button"
              color="warning"
              variant="flat"
              size="sm"
              disabled
            >Archive selected</um-button>
          </um-badge>
          <um-button
            data-action="clear-selection"
            type="button"
            color="default"
            variant="bordered"
            size="sm"
            disabled
          >Clear selection</um-button>
        </div>
      </div>

      <div data-table-region style="display:grid;gap:0.75rem">
        <um-table striped aria-label="Workspace course catalog">
          <um-table-header>
            <um-table-row>
              <um-table-column width="3rem">
                <um-checkbox data-select-page aria-label="Select all rows on this page"></um-checkbox>
              </um-table-column>
              <um-table-column>Course</um-table-column>
              <um-table-column>Owner</um-table-column>
              <um-table-column>Department</um-table-column>
              <um-table-column>Status</um-table-column>
              <um-table-column>Updated</um-table-column>
            </um-table-row>
          </um-table-header>
          <um-table-body data-workbench-body></um-table-body>
        </um-table>

        <div style="display:flex;justify-content:space-between;align-items:center;gap:0.75rem;flex-wrap:wrap">
          <span data-range-label style="font-size:0.875rem;color:var(--um-foreground-600)"></span>
          <um-pagination
            data-workbench-pagination
            label="Workbench pages"
            total="3"
            page="1"
            show-controls
            color="primary"
          ></um-pagination>
        </div>
      </div>

      <div data-empty-region hidden>
        <um-empty-state
          title="No matching records"
          description="Try broadening your search query or resetting the status filter."
          size="compact"
        >
          <um-button
            slot="action"
            data-action="clear-filters"
            type="button"
            color="primary"
            variant="flat"
          >Clear filters</um-button>
        </um-empty-state>
      </div>

      <p
        role="status"
        aria-live="polite"
        data-workbench-status-text
        style="margin:0;font-size:0.875rem;color:var(--um-foreground-600)"
      ></p>
    </section>
  `

  const root = container.querySelector<HTMLElement>('[data-testid="data-workbench"]')!
  const searchEl = root.querySelector<UmSearchInput>('[data-workbench-search]')!
  const statusSelect = root.querySelector<UmSelect>('[data-workbench-status]')!
  const selectionBadge = root.querySelector<HTMLElement>('[data-selection-badge]')!
  const archiveBtn = root.querySelector<HTMLElement>('[data-action="archive-selected"]')!
  const clearSelBtn = root.querySelector<HTMLElement>('[data-action="clear-selection"]')!
  const selectPageCb = root.querySelector<UmCheckbox>('[data-select-page]')!
  const tableRegion = root.querySelector<HTMLElement>('[data-table-region]')!
  const tableBodyEl = root.querySelector<HTMLElement>('[data-workbench-body]')!
  const rangeLabel = root.querySelector<HTMLElement>('[data-range-label]')!
  const paginationEl = root.querySelector<UmPagination>('[data-workbench-pagination]')!
  const emptyRegion = root.querySelector<HTMLElement>('[data-empty-region]')!
  const clearFiltersBtn = root.querySelector<HTMLElement>('[data-action="clear-filters"]')!
  const statusText = root.querySelector<HTMLElement>('[data-workbench-status-text]')!

  const abort = new AbortController()
  const { signal } = abort

  const getFiltered = (): WorkbenchRecord[] => {
    const query = searchQuery.trim().toLowerCase()
    return records.filter(record => {
      if (statusFilter !== 'all' && record.status !== statusFilter) return false
      if (!query) return true
      return (
        record.name.toLowerCase().includes(query) ||
        record.owner.toLowerCase().includes(query) ||
        record.department.toLowerCase().includes(query)
      )
    })
  }

  const render = (announcement?: string) => {
    const filtered = getFiltered()
    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
    if (currentPage > totalPages) currentPage = totalPages

    const start = (currentPage - 1) * PAGE_SIZE
    const pageRows = filtered.slice(start, start + PAGE_SIZE)

    // Sync selection toolbar
    const selectedCount = selectedIds.size
    selectionBadge.setAttribute('content', String(selectedCount))
    if (selectedCount > 0) {
      selectionBadge.removeAttribute('invisible')
      archiveBtn.removeAttribute('disabled')
      clearSelBtn.removeAttribute('disabled')
    } else {
      selectionBadge.setAttribute('invisible', '')
      archiveBtn.setAttribute('disabled', '')
      clearSelBtn.setAttribute('disabled', '')
    }

    const allPageSelected = pageRows.length > 0 && pageRows.every(row => selectedIds.has(row.id))
    const somePageSelected = pageRows.some(row => selectedIds.has(row.id))
    selectPageCb.checked = allPageSelected
    selectPageCb.toggleAttribute('indeterminate', somePageSelected && !allPageSelected)

    if (filtered.length === 0) {
      tableRegion.hidden = true
      emptyRegion.hidden = false
      statusText.textContent = announcement ?? 'No matching records. Clear filters to restore the catalog.'
      return
    }

    tableRegion.hidden = false
    emptyRegion.hidden = true

    const tbody = tableBodyEl.querySelector('tbody') ?? tableBodyEl
    const fragment = document.createDocumentFragment()
    for (const record of pageRows) {
      const row = document.createElement('um-table-row')
      row.dataset.recordId = record.id
      if (selectedIds.has(record.id)) row.setAttribute('selected', '')

      const checkCell = document.createElement('um-table-cell')
      const cb = document.createElement('um-checkbox') as UmCheckbox
      cb.dataset.rowSelect = record.id
      cb.setAttribute('aria-label', `Select ${record.name}`)
      if (selectedIds.has(record.id)) cb.setAttribute('checked', '')
      checkCell.appendChild(cb)

      const nameCell = document.createElement('um-table-cell')
      nameCell.textContent = record.name

      const ownerCell = document.createElement('um-table-cell')
      ownerCell.textContent = record.owner

      const deptCell = document.createElement('um-table-cell')
      deptCell.textContent = record.department

      const statusCell = document.createElement('um-table-cell')
      statusCell.dataset.statusCell = record.status
      statusCell.textContent = statusLabel(record.status)

      const updatedCell = document.createElement('um-table-cell')
      updatedCell.textContent = record.updated

      row.append(checkCell, nameCell, ownerCell, deptCell, statusCell, updatedCell)
      fragment.appendChild(row)
    }
    tbody.replaceChildren(fragment)

    paginationEl.total = totalPages
    paginationEl.page = currentPage

    const end = Math.min(start + PAGE_SIZE, filtered.length)
    rangeLabel.textContent = `Showing ${start + 1}–${end} of ${filtered.length} records (page ${currentPage} of ${totalPages})`
    statusText.textContent =
      announcement ??
      `${filtered.length} ${filtered.length === 1 ? 'record' : 'records'} shown; ${selectedCount} selected.`
  }

  const updateSearch = (value: string) => {
    searchQuery = value
    currentPage = 1
    render()
  }

  searchEl.addEventListener('um-value-change', event => {
    updateSearch((event as CustomEvent<{ value: string }>).detail.value)
  }, { signal })
  searchEl.addEventListener('um-search', event => {
    updateSearch((event as CustomEvent<{ value: string }>).detail.value)
  }, { signal })
  searchEl.addEventListener('um-clear', () => {
    updateSearch('')
  }, { signal })

  statusSelect.addEventListener('um-selection-change', event => {
    const value = (event as CustomEvent<{ value: string }>).detail.value
    statusFilter = value === 'active' || value === 'draft' || value === 'archived' ? value : 'all'
    currentPage = 1
    render()
  }, { signal })

  selectPageCb.addEventListener('um-change', event => {
    const checked = (event as CustomEvent<{ checked: boolean }>).detail.checked
    const filtered = getFiltered()
    const start = (currentPage - 1) * PAGE_SIZE
    const pageRows = filtered.slice(start, start + PAGE_SIZE)
    for (const row of pageRows) {
      if (checked) selectedIds.add(row.id)
      else selectedIds.delete(row.id)
    }
    render()
  }, { signal })

  tableBodyEl.addEventListener('um-change', event => {
    const target = event.target as HTMLElement | null
    const id = target?.dataset.rowSelect
    if (!id) return
    const checked = (event as CustomEvent<{ checked: boolean }>).detail.checked
    if (checked) selectedIds.add(id)
    else selectedIds.delete(id)
    render()
  }, { signal })

  paginationEl.addEventListener('um-change', event => {
    const nextPage = (event as CustomEvent<{ page: number }>).detail.page
    currentPage = nextPage
    render(`Moved to page ${nextPage}.`)
  }, { signal })

  archiveBtn.addEventListener('click', () => {
    if (archiveBtn.hasAttribute('disabled') || selectedIds.size === 0) return
    let archivedCount = 0
    for (const record of records) {
      if (selectedIds.has(record.id)) {
        record.status = 'archived'
        archivedCount++
      }
    }
    selectedIds.clear()
    render(`Archived ${archivedCount} ${archivedCount === 1 ? 'record' : 'records'}.`)
  }, { signal })

  clearSelBtn.addEventListener('click', () => {
    if (clearSelBtn.hasAttribute('disabled')) return
    selectedIds.clear()
    render('Selection cleared.')
  }, { signal })

  clearFiltersBtn.addEventListener('click', () => {
    searchQuery = ''
    statusFilter = 'all'
    currentPage = 1
    searchEl.value = ''
    statusSelect.setAttribute('value', 'all')
    render('Filters cleared. Showing all records.')
  }, { signal })

  render()

  return () => {
    abort.abort()
  }
}
