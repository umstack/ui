export type TableSortDirection = 'asc' | 'desc'

export interface TableSort {
  readonly column: string
  readonly direction: TableSortDirection
}

export interface TableUrlState {
  readonly sort: TableSort | null
  readonly filters: Readonly<Record<string, string>>
  readonly page: number
  readonly pageSize: number
}

export interface TableUrlParamNames {
  sort?: string
  dir?: string
  page?: string
  pageSize?: string
  filterPrefix?: string
}

export interface TableUrlSchema {
  /** Allowed sortable columns. Unknown column names in the URL are ignored. */
  sortableColumns?: readonly string[]
  /** Allowed filter keys. Unknown filter keys in the URL are ignored. */
  filterKeys?: readonly string[]
  /** Optional custom filter validator. Returning false ignores the URL filter value. */
  validateFilter?: (key: string, value: string) => boolean
  /** Allowed page sizes. Values not in this list are ignored. */
  pageSizes?: readonly number[]
  /** Optional upper bound on valid page numbers. */
  maxPage?: number
  /** Default state used when URL parameters are absent or invalid. */
  defaults?: Partial<TableUrlState>
  /** Custom query parameter names. */
  paramNames?: TableUrlParamNames
}

export interface TableUrlStateOptions extends TableUrlSchema {
  /** Initial search string (useful for SSR). */
  initialSearch?: string
  /** History update strategy: `'replace'` (default) or `'push'`. */
  historyMode?: 'replace' | 'push'
  /** Injectable window for tests. Defaults to global `window`. */
  target?: Pick<Window, 'location' | 'history' | 'addEventListener' | 'removeEventListener'> | null
}

interface ResolvedParamNames {
  sort: string
  dir: string
  page: string
  pageSize: string
  filterPrefix: string
}

function resolveParamNames(names?: TableUrlParamNames): ResolvedParamNames {
  return {
    sort: names?.sort || 'sort',
    dir: names?.dir || 'dir',
    page: names?.page || 'page',
    pageSize: names?.pageSize || 'pageSize',
    filterPrefix: names?.filterPrefix ?? 'filter_',
  }
}

function resolveDefaults(schema?: TableUrlSchema): TableUrlState {
  const rawPage = schema?.defaults?.page
  const page = typeof rawPage === 'number' && Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1
  const rawPageSize = schema?.defaults?.pageSize
  const pageSize = typeof rawPageSize === 'number' && Number.isInteger(rawPageSize) && rawPageSize >= 1 ? rawPageSize : 20
  const sort = schema?.defaults?.sort ?? null
  const filters: Record<string, string> = {}
  if (schema?.defaults?.filters) {
    for (const [key, value] of Object.entries(schema.defaults.filters)) {
      if (typeof value === 'string' && value.length > 0) filters[key] = value
    }
  }
  return { sort, filters, page, pageSize }
}

function parsePositiveInt(raw: string | null): number | null {
  if (!raw || !/^\d+$/.test(raw.trim())) return null
  const num = Number(raw.trim())
  if (!Number.isSafeInteger(num) || num < 1) return null
  return num
}

function toParams(search: string | URLSearchParams): URLSearchParams {
  if (search instanceof URLSearchParams) return new URLSearchParams(search)
  return new URLSearchParams(search.startsWith('?') ? search.slice(1) : search)
}

function isAllowedFilter(
  key: string,
  value: string,
  allowedKeys: ReadonlySet<string> | null,
  validate?: (key: string, value: string) => boolean,
): boolean {
  if (!key || !value) return false
  if (allowedKeys && !allowedKeys.has(key)) return false
  if (validate && !validate(key, value)) return false
  return true
}

/**
 * Parse table state (`sort`, `filters`, `page`, `pageSize`) from URL query parameters.
 * Invalid, malformed, out-of-range, or disallowed values are safely ignored.
 */
export function parseTableUrlState(
  search: string | URLSearchParams,
  schema: TableUrlSchema = {},
): TableUrlState {
  const params = toParams(search)
  const names = resolveParamNames(schema.paramNames)
  const defaults = resolveDefaults(schema)
  const allowedColumns = schema.sortableColumns ? new Set(schema.sortableColumns) : null
  const allowedFilters = schema.filterKeys ? new Set(schema.filterKeys) : null
  const allowedPageSizes = schema.pageSizes ? new Set(schema.pageSizes) : null

  // Sort & direction
  let sort: TableSort | null = defaults.sort
  const rawSort = params.get(names.sort)?.trim() ?? ''
  if (rawSort) {
    const columnAllowed = !allowedColumns || allowedColumns.has(rawSort)
    const rawDir = params.get(names.dir)?.trim().toLowerCase()
    const validDir = rawDir === undefined || rawDir === '' || rawDir === 'asc' || rawDir === 'desc'
    if (columnAllowed && validDir) {
      sort = {
        column: rawSort,
        direction: rawDir === 'desc' ? 'desc' : 'asc',
      }
    }
  } else if (params.has(names.sort)) {
    // `sort=` records that the default sort was switched off.
    sort = null
  }

  // Page
  let page = defaults.page
  const parsedPage = parsePositiveInt(params.get(names.page))
  if (parsedPage !== null && (schema.maxPage === undefined || parsedPage <= schema.maxPage)) {
    page = parsedPage
  }

  // Page size
  let pageSize = defaults.pageSize
  const parsedPageSize = parsePositiveInt(params.get(names.pageSize))
  if (parsedPageSize !== null && (!allowedPageSizes || allowedPageSizes.has(parsedPageSize))) {
    pageSize = parsedPageSize
  }

  // Filters
  const filters: Record<string, string> = { ...defaults.filters }
  const prefix = names.filterPrefix
  for (const [paramKey, paramValue] of params.entries()) {
    if (!paramKey.startsWith(prefix)) continue
    const filterKey = paramKey.slice(prefix.length)
    if (paramValue === '') {
      delete filters[filterKey]
      continue
    }
    if (!isAllowedFilter(filterKey, paramValue, allowedFilters, schema.validateFilter)) continue
    filters[filterKey] = paramValue
  }

  return { sort, filters, page, pageSize }
}

/**
 * Serialize table state back into a query string (without leading `?`),
 * preserving unrelated query parameters and omitting default values. A default sort or filter that
 * was switched off is written as an empty parameter, so it stays off after a reload.
 */
export function serializeTableUrlState(
  state: TableUrlState,
  schema: TableUrlSchema = {},
  existingSearch: string | URLSearchParams = '',
): string {
  const params = toParams(existingSearch)
  const names = resolveParamNames(schema.paramNames)
  const defaults = resolveDefaults(schema)
  const allowedFilters = schema.filterKeys ? new Set(schema.filterKeys) : null

  // Clear existing table params while preserving unrelated params
  params.delete(names.sort)
  params.delete(names.dir)
  params.delete(names.page)
  params.delete(names.pageSize)
  const prefix = names.filterPrefix
  for (const key of Array.from(params.keys())) {
    if (!key.startsWith(prefix)) continue
    const filterKey = key.slice(prefix.length)
    if (!allowedFilters || allowedFilters.has(filterKey)) {
      params.delete(key)
    }
  }

  if (state.sort) {
    const isDefaultSort =
      defaults.sort !== null &&
      defaults.sort.column === state.sort.column &&
      defaults.sort.direction === state.sort.direction
    if (!isDefaultSort) {
      params.set(names.sort, state.sort.column)
      params.set(names.dir, state.sort.direction)
    }
  } else if (defaults.sort !== null) {
    params.set(names.sort, '')
  }

  if (state.page !== defaults.page) {
    params.set(names.page, String(state.page))
  }

  if (state.pageSize !== defaults.pageSize) {
    params.set(names.pageSize, String(state.pageSize))
  }

  for (const [key, value] of Object.entries(state.filters)) {
    if (!isAllowedFilter(key, value, allowedFilters, schema.validateFilter)) continue
    if (defaults.filters[key] === value) continue
    params.set(`${prefix}${key}`, value)
  }
  for (const key of Object.keys(defaults.filters)) {
    if (!state.filters[key]) params.set(`${prefix}${key}`, '')
  }

  return params.toString()
}

function statesEqual(a: TableUrlState, b: TableUrlState): boolean {
  if (a.page !== b.page || a.pageSize !== b.pageSize) return false
  if ((a.sort === null) !== (b.sort === null)) return false
  if (a.sort && b.sort && (a.sort.column !== b.sort.column || a.sort.direction !== b.sort.direction)) {
    return false
  }
  const aKeys = Object.keys(a.filters)
  const bKeys = Object.keys(b.filters)
  if (aKeys.length !== bKeys.length) return false
  for (const key of aKeys) {
    if (a.filters[key] !== b.filters[key]) return false
  }
  return true
}

/**
 * Synchronizes table sort, filters, page, and pageSize with the URL query string,
 * ignoring invalid address values and preserving unrelated parameters.
 */
export class TableUrlStateController {
  private readonly schema: TableUrlSchema
  private readonly historyMode: 'replace' | 'push'
  private readonly host: Pick<Window, 'location' | 'history' | 'addEventListener' | 'removeEventListener'> | null
  private readonly allowedColumns: ReadonlySet<string> | null
  private readonly allowedFilters: ReadonlySet<string> | null
  private readonly allowedPageSizes: ReadonlySet<number> | null
  private readonly listeners = new Set<() => void>()
  private state: TableUrlState
  private disposed = false

  constructor(options: TableUrlStateOptions = {}) {
    this.schema = options
    this.historyMode = options.historyMode ?? 'replace'
    this.host = options.target !== undefined ? options.target : (typeof window !== 'undefined' ? window : null)
    this.allowedColumns = options.sortableColumns ? new Set(options.sortableColumns) : null
    this.allowedFilters = options.filterKeys ? new Set(options.filterKeys) : null
    this.allowedPageSizes = options.pageSizes ? new Set(options.pageSizes) : null

    const initialSearch = options.initialSearch ?? (this.host ? this.host.location.search : '')
    this.state = parseTableUrlState(initialSearch, this.schema)

    if (this.host) {
      this.host.addEventListener('popstate', this.handlePopState)
    }
  }

  private readonly handlePopState = (): void => {
    this.syncFromLocation()
  }

  private writeUrl(next: TableUrlState): void {
    if (!this.host) return
    const query = serializeTableUrlState(next, this.schema, this.host.location.search)
    const nextUrl = `${this.host.location.pathname}${query ? `?${query}` : ''}${this.host.location.hash}`
    const currentUrl = `${this.host.location.pathname}${this.host.location.search}${this.host.location.hash}`
    if (nextUrl === currentUrl) return
    try {
      if (this.historyMode === 'push') {
        this.host.history.pushState(null, '', nextUrl)
      } else {
        // Routers keep their own data in the current entry; replacing it with null breaks their back button.
        this.host.history.replaceState(this.host.history.state, '', nextUrl)
      }
    } catch {
      // Ignore history restrictions in sandboxed origins.
    }
  }

  private commit(next: TableUrlState, updateUrl = true): void {
    if (this.disposed || statesEqual(this.state, next)) return
    this.state = next
    if (updateUrl) this.writeUrl(next)
    for (const listener of this.listeners) listener()
  }

  getSnapshot(): TableUrlState {
    return this.state
  }

  /** Read the address again, for example after a client-side router changed it without `popstate`. */
  syncFromLocation(): void {
    if (this.disposed || !this.host) return
    const parsed = parseTableUrlState(this.host.location.search, this.schema)
    this.commit(parsed, false)
  }

  setSort(sort: TableSort | null): void {
    if (sort !== null) {
      if (this.allowedColumns && !this.allowedColumns.has(sort.column)) return
      if (sort.direction !== 'asc' && sort.direction !== 'desc') return
    }
    this.commit({ ...this.state, sort, page: 1 })
  }

  toggleSort(column: string): void {
    if (this.allowedColumns && !this.allowedColumns.has(column)) return
    const current = this.state.sort
    if (!current || current.column !== column) {
      this.setSort({ column, direction: 'asc' })
    } else if (current.direction === 'asc') {
      this.setSort({ column, direction: 'desc' })
    } else {
      this.setSort(null)
    }
  }

  setFilter(key: string, value: string | null | undefined): void {
    if (this.allowedFilters && !this.allowedFilters.has(key)) return
    const nextFilters = { ...this.state.filters }
    if (!value) {
      delete nextFilters[key]
    } else {
      if (this.schema.validateFilter && !this.schema.validateFilter(key, value)) return
      nextFilters[key] = value
    }
    this.commit({ ...this.state, filters: nextFilters, page: 1 })
  }

  setFilters(filters: Record<string, string | null | undefined>): void {
    const nextFilters: Record<string, string> = {}
    for (const [key, value] of Object.entries(filters)) {
      if (!value) continue
      if (!isAllowedFilter(key, value, this.allowedFilters, this.schema.validateFilter)) continue
      nextFilters[key] = value
    }
    this.commit({ ...this.state, filters: nextFilters, page: 1 })
  }

  clearFilters(): void {
    this.commit({ ...this.state, filters: {}, page: 1 })
  }

  setPage(page: number): void {
    if (!Number.isInteger(page) || page < 1) return
    if (this.schema.maxPage !== undefined && page > this.schema.maxPage) return
    this.commit({ ...this.state, page })
  }

  setPageSize(pageSize: number): void {
    if (!Number.isInteger(pageSize) || pageSize < 1) return
    if (this.allowedPageSizes && !this.allowedPageSizes.has(pageSize)) return
    this.commit({ ...this.state, pageSize, page: 1 })
  }

  reset(): void {
    this.commit(resolveDefaults(this.schema))
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  dispose(): void {
    if (this.disposed) return
    this.disposed = true
    if (this.host) {
      this.host.removeEventListener('popstate', this.handlePopState)
    }
    this.listeners.clear()
  }
}

export function createTableUrlState(options?: TableUrlStateOptions): TableUrlStateController {
  return new TableUrlStateController(options)
}
