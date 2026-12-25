import type { SemanticColor } from './types.js'

export type ActivityGroupBy = 'none' | 'type' | 'actor' | 'target' | 'type-target' | 'type-actor'

export interface ActivityEvent {
  id: string
  type: string
  actor: string
  target?: string
  summary: string
  detail?: string
  time: string
  dateTime?: string
  /** Optional epoch ms used to bound event coalescing with `groupWindowMs`. */
  timestamp?: number
  /** Explicit key overriding `groupBy` when joining similar adjacent events. */
  groupKey?: string
  color?: SemanticColor
  href?: string
}

export interface ActivityGroup {
  key: string
  type: string
  events: ActivityEvent[]
  actors: string[]
  target?: string
  latestTime: string
  latestDateTime?: string
  color?: SemanticColor
}

export interface ActivityFeedLabels {
  feed: string
  empty: string
  allTypes: string
  filterLabel: string
  showDetails: (count: number) => string
  hideDetails: (count: number) => string
  groupedSummary: (group: ActivityGroup) => string
  showMore: (remaining: number) => string
  loadingMore: string
  groupExpanded: (count: number) => string
  groupCollapsed: string
  filteredAnnouncement: (type: string, count: number) => string
}

export interface ActivityFeedOptions {
  items: readonly ActivityEvent[]
  label?: string
  groupBy?: ActivityGroupBy
  /** Maximum ms difference between joined events when timestamps are provided. */
  groupWindowMs?: number
  filterable?: boolean
  filter?: string | null
  defaultFilter?: string | null
  expandedGroups?: Iterable<string>
  defaultExpandedGroups?: Iterable<string>
  /** Number of grouped entries shown per page. Undefined shows all. */
  pageSize?: number
  hasMore?: boolean
  loadingMore?: boolean
  typeLabels?: Record<string, string>
  labels?: Partial<ActivityFeedLabels>
  onFilterChange?: (filter: string | null) => void
  onExpandedGroupsChange?: (keys: string[]) => void
  onLoadMore?: () => void
}

const defaultLabels: ActivityFeedLabels = {
  feed: 'Activity feed',
  empty: 'No activity yet',
  allTypes: 'All',
  filterLabel: 'Filter activity by type',
  showDetails: count => `Show ${count} events`,
  hideDetails: count => `Hide ${count} events`,
  groupedSummary: group => {
    const first = group.actors[0] ?? ''
    const others = group.actors.length - 1
    const who = others > 0 ? `${first} and ${others} ${others === 1 ? 'other' : 'others'}` : first
    const target = group.target ? ` on ${group.target}` : ''
    return `${who} · ${group.events.length} ${group.type} events${target}`
  },
  showMore: remaining => (remaining > 0 ? `Show more (${remaining} remaining)` : 'Load more'),
  loadingMore: 'Loading…',
  groupExpanded: count => `Expanded group of ${count} events`,
  groupCollapsed: 'Collapsed group',
  filteredAnnouncement: (type, count) => `Showing ${type}: ${count} ${count === 1 ? 'entry' : 'entries'}`,
}

function safeHref(url?: string): string | undefined {
  if (!url) return undefined
  const trimmed = url.trim()
  if (!trimmed) return undefined
  if (trimmed.startsWith('/') || trimmed.startsWith('#') || trimmed.startsWith('./') || trimmed.startsWith('../')) return trimmed
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:') return trimmed
  } catch {
    return undefined
  }
  return undefined
}

function computeJoinKey(event: ActivityEvent, groupBy: ActivityGroupBy): string | null {
  if (groupBy === 'none') return null
  if (event.groupKey) return `custom:${event.groupKey}`
  switch (groupBy) {
    case 'type':
      return `type:${event.type}`
    case 'actor':
      return `actor:${event.actor}`
    case 'target':
      return event.target ? `target:${event.target}` : null
    case 'type-actor':
      return `ta:${event.type}\u001f${event.actor}`
    case 'type-target':
      return `tt:${event.type}\u001f${event.target ?? ''}`
  }
}

/**
 * Join similar adjacent activity events into collapsible groups in O(N).
 * Preserves chronological order and handles empty/duplicate inputs safely.
 */
export function groupActivityEvents(
  items: readonly ActivityEvent[],
  options: { groupBy?: ActivityGroupBy; groupWindowMs?: number; filter?: string | null } = {},
): ActivityGroup[] {
  const groupBy = options.groupBy ?? 'type-target'
  const windowMs = options.groupWindowMs
  const filter = options.filter ?? null
  const seenIds = new Set<string>()
  const groups: ActivityGroup[] = []

  let lastJoinKey: string | null = null
  let lastTimestamp: number | undefined

  for (const event of items) {
    if (!event || typeof event.id !== 'string' || !event.id || seenIds.has(event.id)) continue
    seenIds.add(event.id)
    if (filter && event.type !== filter) continue

    const joinKey = computeJoinKey(event, groupBy)
    const withinWindow = windowMs === undefined
      || event.timestamp === undefined
      || lastTimestamp === undefined
      || Math.abs(event.timestamp - lastTimestamp) <= windowMs

    const current = groups[groups.length - 1]
    if (current && joinKey !== null && joinKey === lastJoinKey && withinWindow) {
      current.events.push(event)
      if (!current.actors.includes(event.actor)) current.actors.push(event.actor)
      lastTimestamp = event.timestamp
    } else {
      groups.push({
        key: `grp:${event.id}`,
        type: event.type,
        events: [event],
        actors: [event.actor],
        target: event.target,
        latestTime: event.time,
        latestDateTime: event.dateTime,
        color: event.color,
      })
      lastJoinKey = joinKey
      lastTimestamp = event.timestamp
    }
  }

  return groups
}

/** Framework-independent controller rendering a timeline-style activity feed that joins similar events. */
export class ActivityFeedController {
  private readonly root: HTMLElement
  private readonly readOptions: () => ActivityFeedOptions
  private connected = false
  private abort: AbortController | undefined
  private internalFilter: string | null | undefined
  private internalExpanded: Set<string> | undefined
  private visiblePages = 1
  private announcement = ''

  private filterBar: HTMLDivElement | undefined
  private listHost: HTMLDivElement | undefined
  private statusEl: HTMLParagraphElement | undefined

  constructor(root: HTMLElement, readOptions: () => ActivityFeedOptions) {
    this.root = root
    this.readOptions = readOptions
  }

  connect() {
    if (this.connected) return
    this.connected = true
    this.abort = new AbortController()
    const options = this.readOptions()
    if (this.internalFilter === undefined) {
      this.internalFilter = options.defaultFilter ?? null
    }
    if (this.internalExpanded === undefined) {
      this.internalExpanded = new Set(options.defaultExpandedGroups ?? [])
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

  private labels(options: ActivityFeedOptions): ActivityFeedLabels {
    return options.labels ? { ...defaultLabels, ...options.labels } : defaultLabels
  }

  private currentFilter(options: ActivityFeedOptions): string | null {
    return options.filter !== undefined ? options.filter : (this.internalFilter ?? null)
  }

  private currentExpanded(options: ActivityFeedOptions): Set<string> {
    if (options.expandedGroups !== undefined) return new Set(options.expandedGroups)
    return this.internalExpanded ?? new Set()
  }

  private buildShell() {
    const signal = this.abort!.signal
    this.root.replaceChildren()

    const filterBar = document.createElement('div')
    filterBar.className = 'activity-feed-filters'
    filterBar.setAttribute('role', 'group')
    filterBar.addEventListener('click', event => this.onFilterClick(event), { signal })

    const listHost = document.createElement('div')
    listHost.className = 'activity-feed-body'
    listHost.addEventListener('click', event => this.onBodyClick(event), { signal })

    const status = document.createElement('p')
    status.className = 'activity-feed-status'
    status.setAttribute('role', 'status')
    status.setAttribute('aria-live', 'polite')

    this.filterBar = filterBar
    this.listHost = listHost
    this.statusEl = status
    this.root.append(filterBar, listHost, status)
  }

  private announce(message: string) {
    this.announcement = message
    if (this.statusEl) this.statusEl.textContent = message
  }

  private onFilterClick(event: MouseEvent) {
    const target = event.target as HTMLElement | null
    const btn = target?.closest<HTMLButtonElement>('[data-activity-filter]')
    if (!btn) return
    const raw = btn.dataset.activityFilter!
    const next = raw === '__all__' ? null : raw
    const options = this.readOptions()
    if (options.filter === undefined) this.internalFilter = next
    this.visiblePages = 1
    const labels = this.labels(options)
    const groups = groupActivityEvents(options.items ?? [], {
      groupBy: options.groupBy,
      groupWindowMs: options.groupWindowMs,
      filter: next,
    })
    const typeName = next ? (options.typeLabels?.[next] ?? next) : labels.allTypes
    this.announce(labels.filteredAnnouncement(typeName, groups.length))
    options.onFilterChange?.(next)
    this.render(options)
    this.filterBar?.querySelector<HTMLButtonElement>(`[data-activity-filter="${CSS.escape(raw)}"]`)?.focus()
  }

  private onBodyClick(event: MouseEvent) {
    const target = event.target as HTMLElement | null
    if (!target) return
    const options = this.readOptions()
    const labels = this.labels(options)

    const expandBtn = target.closest<HTMLButtonElement>('[data-activity-group]')
    if (expandBtn) {
      const key = expandBtn.dataset.activityGroup!
      const count = Number(expandBtn.dataset.activityCount ?? 0)
      const next = new Set(this.currentExpanded(options))
      const opening = !next.has(key)
      if (opening) next.add(key)
      else next.delete(key)
      if (options.expandedGroups === undefined) this.internalExpanded = next
      this.announce(opening ? labels.groupExpanded(count) : labels.groupCollapsed)
      options.onExpandedGroupsChange?.([...next])
      this.render(options)
      this.listHost?.querySelector<HTMLButtonElement>(`[data-activity-group="${CSS.escape(key)}"]`)?.focus()
      return
    }

    if (target.closest('[data-activity-load-more]')) {
      if (options.pageSize && options.pageSize > 0) {
        this.visiblePages++
        this.render(options)
      }
      options.onLoadMore?.()
    }
  }

  private render(options: ActivityFeedOptions) {
    const labels = this.labels(options)
    const items = options.items ?? []
    const activeFilter = this.currentFilter(options)
    const expanded = this.currentExpanded(options)

    const ariaLabel = options.label ?? this.root.getAttribute('aria-label') ?? labels.feed
    if (!this.root.hasAttribute('aria-labelledby')) {
      this.root.setAttribute('aria-label', ariaLabel)
    }

    // Distinct types for filter bar
    const types: string[] = []
    const typeSeen = new Set<string>()
    for (const item of items) {
      if (item?.type && !typeSeen.has(item.type)) {
        typeSeen.add(item.type)
        types.push(item.type)
      }
    }

    const filterBar = this.filterBar!
    filterBar.replaceChildren()
    filterBar.setAttribute('aria-label', labels.filterLabel)
    filterBar.hidden = !options.filterable || types.length < 2
    if (!filterBar.hidden) {
      const makeChip = (value: string, text: string, pressed: boolean) => {
        const btn = document.createElement('button')
        btn.type = 'button'
        btn.className = 'activity-feed-filter'
        btn.dataset.activityFilter = value
        btn.setAttribute('aria-pressed', String(pressed))
        btn.textContent = text
        return btn
      }
      filterBar.append(makeChip('__all__', labels.allTypes, activeFilter === null))
      for (const type of types) {
        filterBar.append(makeChip(type, options.typeLabels?.[type] ?? type, activeFilter === type))
      }
    }

    const allGroups = groupActivityEvents(items, {
      groupBy: options.groupBy,
      groupWindowMs: options.groupWindowMs,
      filter: activeFilter,
    })

    const listHost = this.listHost!
    listHost.replaceChildren()

    if (allGroups.length === 0) {
      const empty = document.createElement('p')
      empty.className = 'activity-feed-empty'
      empty.textContent = labels.empty
      listHost.append(empty)
      return
    }

    const limit = options.pageSize && options.pageSize > 0 ? options.pageSize * this.visiblePages : allGroups.length
    const shownGroups = allGroups.slice(0, limit)
    const remainingLocal = Math.max(0, allGroups.length - shownGroups.length)

    const ol = document.createElement('ol')
    ol.className = 'activity-feed-list'
    ol.setAttribute('role', 'list')
    ol.setAttribute('aria-label', ariaLabel)

    for (const group of shownGroups) {
      const li = document.createElement('li')
      li.className = 'activity-feed-item'
      li.dataset.groupKey = group.key
      if (group.color) li.dataset.color = group.color

      const marker = document.createElement('span')
      marker.className = 'activity-feed-marker'
      marker.setAttribute('aria-hidden', 'true')
      li.append(marker)

      const content = document.createElement('div')
      content.className = 'activity-feed-content'

      if (group.events.length === 1) {
        const event = group.events[0]!
        const row = document.createElement('div')
        row.className = 'activity-feed-headline'

        const safeUrl = safeHref(event.href)
        if (safeUrl) {
          const link = document.createElement('a')
          link.className = 'activity-feed-link'
          link.href = safeUrl
          link.textContent = event.summary
          row.append(link)
        } else {
          const title = document.createElement('span')
          title.className = 'activity-feed-title'
          title.textContent = event.summary
          row.append(title)
        }

        const time = document.createElement('time')
        time.className = 'activity-feed-time'
        if (event.dateTime) time.dateTime = event.dateTime
        time.textContent = event.time
        row.append(time)
        content.append(row)

        if (event.detail) {
          const detail = document.createElement('p')
          detail.className = 'activity-feed-detail'
          detail.textContent = event.detail
          content.append(detail)
        }
      } else {
        const isExpanded = expanded.has(group.key)
        li.dataset.grouped = 'true'

        const row = document.createElement('div')
        row.className = 'activity-feed-headline'

        const title = document.createElement('span')
        title.className = 'activity-feed-title'
        title.textContent = labels.groupedSummary(group)

        const badge = document.createElement('span')
        badge.className = 'activity-feed-count-badge'
        badge.textContent = String(group.events.length)

        const time = document.createElement('time')
        time.className = 'activity-feed-time'
        if (group.latestDateTime) time.dateTime = group.latestDateTime
        time.textContent = group.latestTime

        row.append(title, badge, time)
        content.append(row)

        const toggle = document.createElement('button')
        toggle.type = 'button'
        toggle.className = 'activity-feed-expand'
        toggle.dataset.activityGroup = group.key
        toggle.dataset.activityCount = String(group.events.length)
        toggle.setAttribute('aria-expanded', String(isExpanded))
        toggle.textContent = isExpanded ? labels.hideDetails(group.events.length) : labels.showDetails(group.events.length)
        content.append(toggle)

        if (isExpanded) {
          const sub = document.createElement('ol')
          sub.className = 'activity-feed-sublist'
          sub.setAttribute('role', 'list')
          for (const item of group.events) {
            const subLi = document.createElement('li')
            subLi.className = 'activity-feed-subitem'
            const safeUrl = safeHref(item.href)
            if (safeUrl) {
              const link = document.createElement('a')
              link.className = 'activity-feed-link'
              link.href = safeUrl
              link.textContent = item.summary
              subLi.append(link)
            } else {
              const span = document.createElement('span')
              span.textContent = item.summary
              subLi.append(span)
            }
            const subTime = document.createElement('time')
            subTime.className = 'activity-feed-time'
            if (item.dateTime) subTime.dateTime = item.dateTime
            subTime.textContent = item.time
            subLi.append(subTime)
            sub.append(subLi)
          }
          content.append(sub)
        }
      }

      li.append(content)
      ol.append(li)
    }

    listHost.append(ol)

    if (remainingLocal > 0 || options.hasMore) {
      const moreBtn = document.createElement('button')
      moreBtn.type = 'button'
      moreBtn.className = 'activity-feed-more'
      moreBtn.dataset.activityLoadMore = 'true'
      moreBtn.disabled = Boolean(options.loadingMore)
      moreBtn.textContent = options.loadingMore ? labels.loadingMore : labels.showMore(remainingLocal)
      listHost.append(moreBtn)
    }

    if (this.statusEl && this.statusEl.textContent !== this.announcement) {
      this.statusEl.textContent = this.announcement
    }
  }
}
