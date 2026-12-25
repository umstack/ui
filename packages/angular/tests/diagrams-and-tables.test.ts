import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import type {
  ActivityFeedOptions,
  CommentReplyEvent,
  CommentResolveEvent,
  CommentThreadOptions,
  ComparisonColumn,
  ComparisonTableOptions,
  FlowDiagramOptions,
  FlowNode,
  OrgChartNode,
  OrgChartOptions,
  PivotAggregatorName,
  PivotSort,
  PivotTableOptions,
  SeatMapItem,
  SeatMapOptions,
} from '@umstack/core'
import { orgChartContract } from '../../core/test-support/org-chart-contract.js'
import { flowDiagramContract } from '../../core/test-support/flow-diagram-contract.js'
import { comparisonTableContract } from '../../core/test-support/comparison-table-contract.js'
import { pivotTableContract } from '../../core/test-support/pivot-table-contract.js'
import { commentThreadContract } from '../../core/test-support/comment-thread-contract.js'
import { activityFeedContract } from '../../core/test-support/activity-feed-contract.js'
import { seatMapContract } from '../../core/test-support/seat-map-contract.js'
import { UmOrgChart } from '../dist/org-chart.js'
import { UmFlowDiagram } from '../dist/flow-diagram.js'
import { UmComparisonTable } from '../dist/comparison-table.js'
import { UmPivotTable } from '../dist/pivot-table.js'
import { UmCommentThread } from '../dist/comment-thread.js'
import { UmActivityFeed } from '../dist/activity-feed.js'
import { UmSeatMap } from '../dist/seat-map.js'

function makeHostMount<P extends object, H extends { props: ReturnType<typeof signal<P>> }>(HostClass: new () => H) {
  return async (initial: P) => {
    const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
    const container = document.createElement('div')
    document.body.append(container)
    const ref = createComponent(HostClass, { environmentInjector: app.injector, hostElement: container })
    ref.instance.props.set(initial)
    app.attachView(ref.hostView)
    const flush = async () => { app.tick(); await Promise.resolve(); app.tick() }
    await flush()
    return {
      container,
      flush,
      async update(next: Partial<P>) { ref.instance.props.update(current => ({ ...current, ...next })); await flush() },
      destroy() { ref.destroy(); app.destroy() },
    }
  }
}

class OrgChartHost {
  readonly props = signal<OrgChartOptions>({ items: [] })
  onSel(keys: string[]) { this.props().onSelectionChange?.(keys) }
  onExp(keys: string[]) { this.props().onExpandedChange?.(keys) }
  onAct(node: OrgChartNode) { this.props().onAction?.(node) }
}
Component({
  standalone: true, imports: [UmOrgChart],
  template: `<um-org-chart [items]="props().items" [label]="props().label" [orientation]="props().orientation" [selectionMode]="props().selectionMode" [selectedKeys]="props().selectedKeys" [defaultSelectedKeys]="props().defaultSelectedKeys" [expandedKeys]="props().expandedKeys" [defaultExpandedKeys]="props().defaultExpandedKeys" [searchable]="props().searchable" [hideToolbar]="props().hideToolbar" [disabled]="props().disabled" [labels]="props().labels" (selectionChange)="onSel($event)" (expandedChange)="onExp($event)" (action)="onAct($event)" />`,
})(OrgChartHost)

class FlowDiagramHost {
  readonly props = signal<FlowDiagramOptions>({ nodes: [] })
  onSel(ev: { nodeId: string | null; node: FlowNode | null }) { this.props().onSelect?.(ev.nodeId, ev.node) }
  onAct(node: FlowNode) { this.props().onNodeAction?.(node) }
}
Component({
  standalone: true, imports: [UmFlowDiagram],
  template: `<um-flow-diagram [nodes]="props().nodes" [edges]="props().edges" [label]="props().label" [orientation]="props().orientation" [selectedNodeId]="props().selectedNodeId" [defaultSelectedNodeId]="props().defaultSelectedNodeId" [showSummary]="props().showSummary" [showDetails]="props().showDetails" [disabled]="props().disabled" [labels]="props().labels" (selectNode)="onSel($event)" (nodeAction)="onAct($event)" />`,
})(FlowDiagramHost)

class ComparisonTableHost {
  readonly props = signal<ComparisonTableOptions>({ columns: [], rows: [] })
  onDiff(v: boolean) { this.props().onDifferencesOnlyChange?.(v) }
  onAct(ev: { columnKey: string; column: ComparisonColumn }) { this.props().onColumnAction?.(ev.columnKey, ev.column) }
}
Component({
  standalone: true, imports: [UmComparisonTable],
  template: `<um-comparison-table [columns]="props().columns" [rows]="props().rows" [label]="props().label" [differencesOnly]="props().differencesOnly" [defaultDifferencesOnly]="props().defaultDifferencesOnly" [highlightedColumn]="props().highlightedColumn" [stickyHeader]="props().stickyHeader" [hideToolbar]="props().hideToolbar" [collapsibleGroups]="props().collapsibleGroups" [labels]="props().labels" (differencesOnlyChange)="onDiff($event)" (columnAction)="onAct($event)" />`,
})(ComparisonTableHost)

class PivotTableHost {
  readonly props = signal<PivotTableOptions>({ data: [], rows: [] })
  onAgg(v: PivotAggregatorName) { this.props().onAggregatorChange?.(v) }
  onSort(v: PivotSort | null) { this.props().onSortChange?.(v) }
  onExp(v: string[]) { this.props().onExpandedChange?.(v) }
}
Component({
  standalone: true, imports: [UmPivotTable],
  template: `<um-pivot-table [data]="props().data" [rows]="props().rows" [columns]="props().columns" [valueField]="props().valueField" [aggregator]="props().aggregator" [defaultAggregator]="props().defaultAggregator" [sort]="props().sort" [defaultSort]="props().defaultSort" [expandedKeys]="props().expandedKeys" [defaultExpandedKeys]="props().defaultExpandedKeys" [label]="props().label" [labels]="props().labels" (aggregatorChange)="onAgg($event)" (sortChange)="onSort($event)" (expandedChange)="onExp($event)" />`,
})(PivotTableHost)

class CommentThreadHost {
  readonly props = signal<CommentThreadOptions>({ comments: [] })
  onRep(ev: CommentReplyEvent) { this.props().onReply?.(ev) }
  onRes(ev: CommentResolveEvent) { this.props().onResolveChange?.(ev) }
}
Component({
  standalone: true, imports: [UmCommentThread],
  template: `<um-comment-thread [comments]="props().comments" [label]="props().label" [resolved]="props().resolved" [defaultResolved]="props().defaultResolved" [allowCommentResolve]="props().allowCommentResolve" [allowNewComment]="props().allowNewComment" [collapseWhenResolved]="props().collapseWhenResolved" [readOnly]="props().readOnly" [disabled]="props().disabled" [labels]="props().labels" (reply)="onRep($event)" (resolveChange)="onRes($event)" />`,
})(CommentThreadHost)

class ActivityFeedHost {
  readonly props = signal<ActivityFeedOptions>({ items: [] })
  onFilt(v: string | null) { this.props().onFilterChange?.(v) }
  onExp(v: string[]) { this.props().onExpandedGroupsChange?.(v) }
}
Component({
  standalone: true, imports: [UmActivityFeed],
  template: `<um-activity-feed [items]="props().items" [label]="props().label" [groupBy]="props().groupBy" [filterable]="props().filterable" [filter]="props().filter" [defaultFilter]="props().defaultFilter" [expandedGroups]="props().expandedGroups" [defaultExpandedGroups]="props().defaultExpandedGroups" [labels]="props().labels" (filterChange)="onFilt($event)" (expandedGroupsChange)="onExp($event)" />`,
})(ActivityFeedHost)

class SeatMapHost {
  readonly props = signal<SeatMapOptions>({ items: [] })
  onSel(ev: { ids: string[]; items: SeatMapItem[] }) { this.props().onSelectionChange?.(ev.ids, ev.items) }
}
Component({
  standalone: true, imports: [UmSeatMap],
  template: `<um-seat-map [items]="props().items" [zones]="props().zones" [mode]="props().mode" [label]="props().label" [stageLabel]="props().stageLabel" [selectionMode]="props().selectionMode" [selectedIds]="props().selectedIds" [defaultSelectedIds]="props().defaultSelectedIds" [maxSelected]="props().maxSelected" [name]="props().name" [required]="props().required" [disabled]="props().disabled" [readOnly]="props().readOnly" [errorMessage]="props().errorMessage" [labels]="props().labels" (selectionChange)="onSel($event)" />`,
})(SeatMapHost)

orgChartContract('Angular', makeHostMount(OrgChartHost))
flowDiagramContract('Angular', makeHostMount(FlowDiagramHost))
comparisonTableContract('Angular', makeHostMount(ComparisonTableHost))
pivotTableContract('Angular', makeHostMount(PivotTableHost))
commentThreadContract('Angular', makeHostMount(CommentThreadHost))
activityFeedContract('Angular', makeHostMount(ActivityFeedHost))
seatMapContract('Angular', makeHostMount(SeatMapHost))
