import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { safeLink } from './safe-link.js'
import type { SemanticColor } from './types.js'
import { view } from './element-view.js'
import type { ViewContent, ViewElement } from './element-view.js'
import { eventElement, ViewController } from './element-view-controller.js'

export type ActivityGroupBy = 'none' | 'type' | 'actor' | 'target' | 'type-target' | 'type-actor'

export interface ActivityEvent {
  id: string
  type: string
  actor: string
  target?: string
  summary: string
  detail?: string
  /** Text of the time, already in the language and time zone of the reader. */
  time: string
  /** Machine-readable time in ISO 8601. Also bounds joining when there is no `timestamp`. */
  dateTime?: string
  /** Moment in epoch ms. Bounds joining by `groupWindowMs` and by day. */
  timestamp?: number
  /** Explicit key overriding `groupBy` when joining similar adjacent events. */
  groupKey?: string
  color?: SemanticColor
  /** Only http, https, mailto, and relative addresses become links. */
  href?: string
}

export interface ActivityGroup {
  /** `grp:` and the id of the first event. */
  key: string
  /** Undefined when the events have different types. */
  type?: string
  events: ActivityEvent[]
  actors: string[]
  /** Undefined when the events have different targets. */
  target?: string
  latestTime: string
  latestDateTime?: string
  /** Undefined when the events have different colors. */
  color?: SemanticColor
}

export interface ActivityFeedLabels {
  feed: string
  empty: string
  allTypes: string
  filterLabel: string
  showDetails: (count: number) => string
  hideDetails: (count: number) => string
  /** `type` is the name from `typeLabels`, or undefined when the events have different types. */
  groupedSummary: (group: ActivityGroup, type: string | undefined) => string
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
  /** Longest time in ms between one event and the next in a group. Events without a time are not limited. */
  groupWindowMs?: number
  /** Events of different days are not joined. The days are counted in this IANA time zone. Defaults to `UTC` on both server and client. */
  timeZone?: string
  filterable?: boolean
  filter?: string | null
  defaultFilter?: string | null
  /** Group keys. A group stays expanded while it holds the event that its key names. */
  expandedGroups?: Iterable<string>
  defaultExpandedGroups?: Iterable<string>
  /** Number of grouped entries shown per page. Undefined shows all. */
  pageSize?: number
  hasMore?: boolean
  loadingMore?: boolean
  typeLabels?: Record<string, string>
  labels?: Partial<ActivityFeedLabels>
  /** Language of the texts. Adapters pass the one from the nearest provider. */
  i18n?: I18nContextValue
  onFilterChange?: (filter: string | null) => void
  onExpandedGroupsChange?: (keys: string[]) => void
  /** Called when every loaded entry is shown and `hasMore` is true. */
  onLoadMore?: () => void
}

const activityFeedLabels = /* @__PURE__ */ labelTable<ActivityFeedLabels>(({ t }) => ({
  feed: t('activityFeed.feed', 'Activity feed'),
  empty: t('activityFeed.empty', 'No activity yet'),
  allTypes: t('activityFeed.allTypes', 'All'),
  filterLabel: t('activityFeed.filterLabel', 'Filter activity by type'),
  showDetails: count => t('activityFeed.showDetails', { one: 'Show {count} event', other: 'Show {count} events' }, { count }),
  hideDetails: count => t('activityFeed.hideDetails', { one: 'Hide {count} event', other: 'Hide {count} events' }, { count }),
  groupedSummary: (group, type) => {
    const actor = group.actors[0] ?? ''
    const others = group.actors.length - 1
    const count = group.events.length
    const who = others > 0 ? t('activityFeed.groupActors', { one: '{actor} and {count} other', other: '{actor} and {count} others' }, { actor, count: others }) : actor
    const events = type
      ? t('activityFeed.groupTypeEvents', { one: '{count} {type} event', other: '{count} {type} events' }, { type, count })
      : t('activityFeed.groupEvents', { one: '{count} event', other: '{count} events' }, { count })
    return `${who} · ${group.target ? t('activityFeed.groupTarget', '{events} on {target}', { events, target: group.target }) : events}`
  },
  showMore: remaining => (remaining > 0
    ? t('activityFeed.showRemaining', 'Show more ({count} remaining)', { count: remaining })
    : t('activityFeed.loadMore', 'Load more')),
  loadingMore: t('activityFeed.loadingMore', 'Loading…'),
  groupExpanded: count => t('activityFeed.groupExpanded', { one: 'Expanded group of {count} event', other: 'Expanded group of {count} events' }, { count }),
  groupCollapsed: t('activityFeed.groupCollapsed', 'Collapsed group'),
  filteredAnnouncement: (type, count) => t('activityFeed.filteredAnnouncement', { one: 'Showing {type}: {count} entry', other: 'Showing {type}: {count} entries' }, { type, count }),
}))

interface EventTime {
  /** Undefined when the event has no time of day. */
  moment: number | undefined
  day: string | undefined
}

/** Reads when an event happened. A `dateTime` without an offset is already local, so its own date counts. */
function timeReader(timeZone: string): (event: ActivityEvent) => EventTime {
  const days = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' })
  return ({ timestamp, dateTime }) => {
    if (timestamp !== undefined && Number.isFinite(timestamp)) return { moment: timestamp, day: days.format(timestamp) }
    const [, date, clock, offset] = /^(\d{4}-\d\d-\d\d)(?:[T ]([\d:.,]+)(Z|[+-]\d\d:?\d\d)?)?$/i.exec(dateTime?.trim() ?? '') ?? []
    const moment = clock ? Date.parse(`${date}T${clock}${offset ?? 'Z'}`) : Number.NaN
    if (Number.isNaN(moment)) return { moment: undefined, day: date }
    return { moment, day: offset ? days.format(moment) : date }
  }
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

/** The value that all events share. */
function shared<Value>(events: readonly ActivityEvent[], read: (event: ActivityEvent) => Value): Value | undefined {
  const value = read(events[0]!)
  return events.every(event => read(event) === value) ? value : undefined
}

/**
 * Join neighbouring events that `groupBy` calls similar, in O(N). Two events are not joined when more than
 * `groupWindowMs` lies between them or when they are from different days. The order stays, and repeated ids are left out.
 */
export function groupActivityEvents(
  items: readonly ActivityEvent[],
  options: { groupBy?: ActivityGroupBy; groupWindowMs?: number; timeZone?: string; filter?: string | null } = {},
): ActivityGroup[] {
  const { groupBy = 'type-target', groupWindowMs = Number.POSITIVE_INFINITY, filter } = options
  const timeOf = timeReader(options.timeZone ?? 'UTC')
  const seen = new Set<string>()
  const runs: { joinKey: string | null; events: ActivityEvent[]; latest: ActivityEvent; latestMoment: number | undefined; last: EventTime }[] = []

  for (const event of items) {
    if (!event?.id || seen.has(event.id)) continue
    seen.add(event.id)
    if (filter && event.type !== filter) continue
    const joinKey = computeJoinKey(event, groupBy)
    const { moment, day } = timeOf(event)
    const run = runs.at(-1)
    const joins = run && joinKey !== null && run.joinKey === joinKey
      && (moment === undefined || run.last.moment === undefined || Math.abs(moment - run.last.moment) <= groupWindowMs)
      && (day === undefined || run.last.day === undefined || day === run.last.day)
    if (!joins) {
      runs.push({ joinKey, events: [event], latest: event, latestMoment: moment, last: { moment, day } })
      continue
    }
    run.events.push(event)
    // An event without a time must not make the group forget the time before it.
    run.last = { moment: moment ?? run.last.moment, day: day ?? run.last.day }
    if (moment !== undefined && run.latestMoment !== undefined && moment > run.latestMoment) {
      run.latest = event
      run.latestMoment = moment
    }
  }

  return runs.map(({ events, latest }) => ({
    key: `grp:${events[0]!.id}`,
    type: shared(events, event => event.type),
    events,
    actors: [...new Set(events.map(event => event.actor))],
    target: shared(events, event => event.target),
    latestTime: latest.time,
    latestDateTime: latest.dateTime,
    color: shared(events, event => event.color),
  }))
}

const ALL_TYPES = '__all__'

/** Renders and manages an activity feed that joins similar events, inside the element of an adapter. */
export class ActivityFeedController extends ViewController<ActivityFeedOptions> {
  private ownFilter: string | null | undefined
  private lastFilter: string | null | undefined
  private ownExpanded: ReadonlySet<string> | undefined
  private pages = 1
  private groups: ActivityGroup[] = []
  /** Entries on the screen when more were asked for. */
  private countBeforeMore = 0
  /** Entry of each event on the screen, so a group keeps its elements when a new event joins it at the top. */
  private entryOf = new Map<string, string>()

  private get labels(): ActivityFeedLabels { return activityFeedLabels(this.options.labels, this.options.i18n) }
  private get filter(): string | null {
    const { filter } = this.options
    return (filter === undefined ? this.ownFilter : filter) ?? null
  }
  private get expanded(): ReadonlySet<string> {
    const { expandedGroups } = this.options
    return expandedGroups === undefined ? this.ownExpanded ?? new Set() : new Set(expandedGroups)
  }
  private get shownCount(): number {
    const { pageSize } = this.options
    return pageSize && pageSize > 0 ? Math.min(pageSize * this.pages, this.groups.length) : this.groups.length
  }

  protected listen(root: HTMLElement, signal: AbortSignal) {
    root.addEventListener('click', event => this.click(event), { signal })
  }

  private join(filter: string | null): ActivityGroup[] {
    const { items, groupBy, groupWindowMs, timeZone } = this.options
    return groupActivityEvents(items ?? [], { groupBy, groupWindowMs, timeZone, filter })
  }

  protected override prepare() {
    const { options } = this
    if (this.ownFilter === undefined) this.ownFilter = options.defaultFilter ?? null
    this.ownExpanded ??= new Set(options.defaultExpandedGroups)
    if (this.filter !== this.lastFilter) this.pages = 1
    this.lastFilter = this.filter
    this.groups = this.join(this.filter)

    const entries = new Map<string, string>()
    const used = new Set<string>()
    for (const { key, events } of this.groups) {
      const entry = events.map(event => this.entryOf.get(event.id)).find(known => known !== undefined && !used.has(known)) ?? key
      used.add(entry)
      for (const event of events) entries.set(event.id, entry)
    }
    this.entryOf = entries
  }

  protected override fallbackFocus(lost: HTMLElement): HTMLElement | null {
    if (lost.dataset.activityFilter !== undefined) return this.find('data-activity-filter', ALL_TYPES)
    const items = this.root!.querySelectorAll<HTMLElement>('.activity-feed-item')
    // After the last page, focus moves on to the first entry that was not there before.
    const item = lost.dataset.activityLoadMore === undefined ? items[0] : items[Math.min(this.countBeforeMore, items.length - 1)]
    if (item) item.tabIndex = -1
    return item ?? null
  }

  private isExpanded({ events }: ActivityGroup): boolean {
    const { expanded } = this
    return events.some(event => expanded.has(`grp:${event.id}`))
  }

  private click(event: MouseEvent) {
    const { options, labels } = this
    const type = eventElement(event, 'data-activity-filter')?.dataset.activityFilter
    if (type !== undefined) {
      const next = type === ALL_TYPES ? null : type
      if (next === this.filter) return
      if (options.filter === undefined) this.ownFilter = next
      const name = next === null ? labels.allTypes : options.typeLabels?.[next] ?? next
      this.announceOnce(() => this.filter === next, labels.filteredAnnouncement(name, this.join(next).length))
      options.onFilterChange?.(next)
      this.render()
      return
    }

    const key = eventElement(event, 'data-activity-group')?.dataset.activityGroup
    const group = key === undefined ? undefined : this.groups.find(item => item.key === key)
    if (group) {
      const open = !this.isExpanded(group)
      const keys = new Set(this.expanded)
      if (open) keys.add(group.key)
      else for (const { id } of group.events) keys.delete(`grp:${id}`)
      if (options.expandedGroups === undefined) this.ownExpanded = keys
      this.announceOnce(() => this.isExpanded(group) === open, open ? labels.groupExpanded(group.events.length) : labels.groupCollapsed)
      options.onExpandedGroupsChange?.([...keys])
      this.render()
      return
    }

    if (!eventElement(event, 'data-activity-load-more') || options.loadingMore) return
    this.countBeforeMore = this.shownCount
    const allShown = this.shownCount === this.groups.length
    this.pages++
    if (allShown) options.onLoadMore?.()
    this.render()
  }

  protected override rootAttributes() { return this.rootName(this.options.label, this.labels.feed) }

  protected content(): ViewContent {
    const { options, labels, filter, groups } = this
    const types = new Set<string>((options.items ?? []).map(item => item?.type).filter(Boolean))
    // The chosen type stays in the list when its last event is gone, or the reader could not turn it off.
    if (filter !== null) types.add(filter)
    const chip = (value: string, text: string, pressed: boolean) =>
      view('button', { key: value, type: 'button', class: 'activity-feed-filter', 'aria-pressed': pressed, 'data-activity-filter': value }, text)
    const shown = groups.slice(0, this.shownCount)
    const remaining = groups.length - shown.length
    return [
      options.filterable && types.size > 1 && view('div', { class: 'activity-feed-filters', role: 'group', 'aria-label': labels.filterLabel },
        chip(ALL_TYPES, labels.allTypes, filter === null),
        [...types].map(type => chip(type, options.typeLabels?.[type] ?? type, filter === type))),
      view('div', { class: 'activity-feed-body' },
        shown.length
          ? view('ol', { class: 'activity-feed-list', role: 'list', ...this.name(options.label, labels.feed) },
            shown.map(group => this.entry(group, labels)))
          : view('p', { class: 'activity-feed-empty' }, labels.empty),
        (remaining > 0 || options.hasMore) && view('button', {
          type: 'button',
          class: 'activity-feed-more',
          // Not `disabled`, because that would drop focus while the next entries load.
          'aria-disabled': options.loadingMore ? 'true' : undefined,
          'data-activity-load-more': true,
        }, options.loadingMore ? labels.loadingMore : labels.showMore(remaining))),
      view('p', { class: 'activity-feed-status', role: 'status', 'aria-live': 'polite' }, this.status),
    ]
  }

  private entry(group: ActivityGroup, labels: ActivityFeedLabels): ViewElement {
    const { events } = group
    const joined = events.length > 1
    const open = joined && this.isExpanded(group)
    const summary = labels.groupedSummary(group, group.type === undefined ? undefined : this.options.typeLabels?.[group.type] ?? group.type)
    const toggle = open ? labels.hideDetails(events.length) : labels.showDetails(events.length)
    const time = (text: string, dateTime: string | undefined) => view(dateTime ? 'time' : 'span', { class: 'activity-feed-time', datetime: dateTime }, text)
    const title = (event: ActivityEvent) => {
      const link = safeLink(event.href, ['mailto:'])
      return link
        ? view('a', { class: 'activity-feed-link', href: link.href }, event.summary)
        : view('span', { class: 'activity-feed-title' }, event.summary)
    }
    const detail = (event: ActivityEvent) => event.detail && view('p', { class: 'activity-feed-detail' }, event.detail)

    return view('li', {
      key: this.entryOf.get(events[0]!.id)!, class: 'activity-feed-item', 'data-group-key': group.key, 'data-color': group.color, 'data-grouped': joined,
    },
    view('span', { class: 'activity-feed-marker', 'aria-hidden': 'true' }),
    view('div', { class: 'activity-feed-content' }, joined
      ? [
        view('div', { class: 'activity-feed-headline' },
          view('span', { class: 'activity-feed-title' }, summary),
          // The summary already says how many.
          view('span', { class: 'activity-feed-count-badge', 'aria-hidden': 'true' }, String(events.length)),
          time(group.latestTime, group.latestDateTime)),
        view('button', {
          type: 'button', class: 'activity-feed-expand', 'aria-expanded': open, 'aria-label': `${toggle}: ${summary}`, 'data-activity-group': group.key,
        }, toggle),
        open && view('ol', { class: 'activity-feed-sublist', role: 'list' }, events.map(event =>
          view('li', { key: event.id, class: 'activity-feed-subitem' }, title(event), time(event.time, event.dateTime), detail(event)))),
      ]
      : [view('div', { class: 'activity-feed-headline' }, title(events[0]!), time(events[0]!.time, events[0]!.dateTime)), detail(events[0]!)]))
  }
}
