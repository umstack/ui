import '@umstack/core/css/activity-feed'
import {
  afterRenderEffect, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef,
  inject, input, output, untracked, viewChild,
} from '@angular/core'
import { cls, ActivityFeedController } from '@umstack/core'
import type { ActivityEvent, ActivityFeedLabels, ActivityFeedOptions, ActivityGroupBy } from '@umstack/core'

export type { ActivityEvent, ActivityFeedLabels, ActivityFeedOptions, ActivityGroup, ActivityGroupBy } from '@umstack/core'

@Component({
  selector: 'um-activity-feed',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<section #rootEl [class]="cls('activity-feed', class())" [attr.aria-label]="label() ?? null"></section>`,
})
export class UmActivityFeed {
  readonly items = input<readonly ActivityEvent[]>([])
  readonly label = input<string | undefined>(undefined)
  readonly groupBy = input<ActivityGroupBy | undefined>(undefined)
  readonly groupWindowMs = input<number | undefined>(undefined)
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
  private readonly options = computed<ActivityFeedOptions>(() => ({
    items: this.items(),
    label: this.label(),
    groupBy: this.groupBy(),
    groupWindowMs: this.groupWindowMs(),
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
    onFilterChange: filter => this.filterChange.emit(filter),
    onExpandedGroupsChange: keys => this.expandedGroupsChange.emit(keys),
    onLoadMore: () => this.loadMore.emit(),
  }))
  private controller: ActivityFeedController | undefined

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
}
