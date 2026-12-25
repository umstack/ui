import '@umstack/core/css/activity-feed'
import {
  afterRenderEffect, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef,
  inject, input, output, untracked, viewChild,
} from '@angular/core'
import type { AfterViewInit } from '@angular/core'
import { cls, ActivityFeedController } from '@umstack/core'
import type { ActivityEvent, ActivityFeedLabels, ActivityFeedOptions, ActivityGroupBy } from '@umstack/core'
import { injectServerView } from './server-view.js'
import { injectI18n } from './i18n.js'

export type { ActivityEvent, ActivityFeedLabels, ActivityFeedOptions, ActivityGroup, ActivityGroupBy } from '@umstack/core'

@Component({
  selector: 'um-activity-feed',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<section #rootEl [class]="cls('activity-feed', class())" [attr.aria-label]="label() ?? null"></section>`,
})
export class UmActivityFeed implements AfterViewInit {
  readonly items = input<readonly ActivityEvent[]>([])
  readonly label = input<string | undefined>(undefined)
  readonly groupBy = input<ActivityGroupBy | undefined>(undefined)
  readonly groupWindowMs = input<number | undefined>(undefined)
  readonly timeZone = input<string | undefined>(undefined)
  readonly filterable = input<boolean | undefined>(undefined)
  readonly filter = input<string | null | undefined>(undefined)
  readonly defaultFilter = input<string | null | undefined>(undefined)
  readonly expandedGroups = input<Iterable<string> | undefined>(undefined)
  readonly defaultExpandedGroups = input<Iterable<string> | undefined>(undefined)
  readonly pageSize = input<number | undefined>(undefined)
  readonly hasMore = input<boolean | undefined>(undefined)
  readonly loadingMore = input<boolean | undefined>(undefined)
  readonly typeLabels = input<Record<string, string> | undefined>(undefined)
  readonly labels = input<Partial<ActivityFeedLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly filterChange = output<string | null>()
  readonly expandedGroupsChange = output<string[]>()
  readonly loadMore = output<void>()

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly i18n = injectI18n()
  private readonly options = computed<ActivityFeedOptions>(() => ({
    items: this.items(),
    label: this.label(),
    groupBy: this.groupBy(),
    groupWindowMs: this.groupWindowMs(),
    timeZone: this.timeZone(),
    filterable: this.filterable(),
    filter: this.filter(),
    defaultFilter: this.defaultFilter(),
    expandedGroups: this.expandedGroups(),
    defaultExpandedGroups: this.defaultExpandedGroups(),
    pageSize: this.pageSize(),
    hasMore: this.hasMore(),
    loadingMore: this.loadingMore(),
    typeLabels: this.typeLabels(),
    labels: this.labels(),
    i18n: this.i18n(),
    onFilterChange: filter => this.filterChange.emit(filter),
    onExpandedGroupsChange: keys => this.expandedGroupsChange.emit(keys),
    onLoadMore: () => this.loadMore.emit(),
  }))
  private controller: ActivityFeedController | undefined
  private readonly renderOnServer = injectServerView()

  constructor() {
    afterRenderEffect(() => {
      this.options()
      const root = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) { this.controller.sync(); return }
        this.controller = new ActivityFeedController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }

  ngAfterViewInit() { this.renderOnServer(this.rootEl().nativeElement, () => new ActivityFeedController(null, this.options)) }
}
