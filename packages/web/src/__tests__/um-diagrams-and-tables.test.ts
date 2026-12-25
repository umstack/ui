import '../register.js'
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
  PivotCellSelection,
  PivotSort,
  PivotTableOptions,
  SeatMapItem,
  SeatMapOptions,
} from '@umstack/core'
import { orgChartContract } from '../../../core/test-support/org-chart-contract.js'
import { flowDiagramContract } from '../../../core/test-support/flow-diagram-contract.js'
import { comparisonTableContract } from '../../../core/test-support/comparison-table-contract.js'
import { pivotTableContract } from '../../../core/test-support/pivot-table-contract.js'
import { commentThreadContract } from '../../../core/test-support/comment-thread-contract.js'
import { activityFeedContract } from '../../../core/test-support/activity-feed-contract.js'
import { seatMapContract } from '../../../core/test-support/seat-map-contract.js'
import type { UmOrgChart } from '../elements/um-org-chart.js'
import type { UmFlowDiagram } from '../elements/um-flow-diagram.js'
import type { UmComparisonTable } from '../elements/um-comparison-table.js'
import type { UmPivotTable } from '../elements/um-pivot-table.js'
import type { UmCommentThread } from '../elements/um-comment-thread.js'
import type { UmActivityFeed } from '../elements/um-activity-feed.js'
import type { UmSeatMap } from '../elements/um-seat-map.js'

function setAttr(el: HTMLElement, attr: string, value: unknown) {
  if (value === undefined || value === false || value === null) el.removeAttribute(attr)
  else el.setAttribute(attr, value === true ? '' : String(value))
}

orgChartContract('Web', async initial => {
  const container = document.createElement('div')
  const el = document.createElement('um-org-chart') as UmOrgChart
  let current = initial
  el.addEventListener('um-selection-change', e => current.onSelectionChange?.((e as CustomEvent<{ keys: string[] }>).detail.keys))
  el.addEventListener('um-expanded-change', e => current.onExpandedChange?.((e as CustomEvent<{ keys: string[] }>).detail.keys))
  el.addEventListener('um-action', e => current.onAction?.((e as CustomEvent<{ node: OrgChartNode }>).detail.node))
  const apply = (props: Partial<OrgChartOptions>) => {
    if ('items' in props && props.items) el.items = props.items
    if ('selectedKeys' in props) el.selectedKeys = props.selectedKeys
    if ('defaultSelectedKeys' in props) el.defaultSelectedKeys = props.defaultSelectedKeys
    if ('expandedKeys' in props) el.expandedKeys = props.expandedKeys
    if ('defaultExpandedKeys' in props) el.defaultExpandedKeys = props.defaultExpandedKeys
    if ('labels' in props) el.labels = props.labels
    if ('label' in props) setAttr(el, 'label', props.label)
    if ('orientation' in props) setAttr(el, 'orientation', props.orientation)
    if ('selectionMode' in props) setAttr(el, 'selection-mode', props.selectionMode)
    if ('searchable' in props) setAttr(el, 'searchable', props.searchable)
    if ('hideToolbar' in props) setAttr(el, 'hide-toolbar', props.hideToolbar)
    if ('disabled' in props) setAttr(el, 'disabled', props.disabled)
  }
  apply(initial)
  container.append(el)
  document.body.append(container)
  return {
    container,
    flush: () => Promise.resolve(),
    destroy: () => container.remove(),
    async update(next) { current = { ...current, ...next }; apply(next); await Promise.resolve() },
  }
})

flowDiagramContract('Web', async initial => {
  const container = document.createElement('div')
  const el = document.createElement('um-flow-diagram') as UmFlowDiagram
  let current = initial
  el.addEventListener('um-select', e => {
    const { nodeId, node } = (e as CustomEvent<{ nodeId: string | null; node: FlowNode | null }>).detail
    current.onSelect?.(nodeId, node)
  })
  el.addEventListener('um-node-action', e => current.onNodeAction?.((e as CustomEvent<{ node: FlowNode }>).detail.node))
  const apply = (props: Partial<FlowDiagramOptions>) => {
    if ('nodes' in props && props.nodes) el.nodes = props.nodes
    if ('edges' in props && props.edges) el.edges = props.edges
    if ('selectedNodeId' in props) el.selectedNodeId = props.selectedNodeId
    if ('labels' in props) el.labels = props.labels
    if ('label' in props) setAttr(el, 'label', props.label)
    if ('orientation' in props) setAttr(el, 'orientation', props.orientation)
    if ('defaultSelectedNodeId' in props) setAttr(el, 'default-selected-node-id', props.defaultSelectedNodeId)
    if ('disabled' in props) setAttr(el, 'disabled', props.disabled)
  }
  apply(initial)
  container.append(el)
  document.body.append(container)
  return {
    container,
    flush: () => Promise.resolve(),
    destroy: () => container.remove(),
    async update(next) { current = { ...current, ...next }; apply(next); await Promise.resolve() },
  }
})

comparisonTableContract('Web', async initial => {
  const container = document.createElement('div')
  const el = document.createElement('um-comparison-table') as UmComparisonTable
  let current = initial
  el.addEventListener('um-differences-only-change', e => current.onDifferencesOnlyChange?.((e as CustomEvent<{ differencesOnly: boolean }>).detail.differencesOnly))
  el.addEventListener('um-column-action', e => {
    const { columnKey, column } = (e as CustomEvent<{ columnKey: string; column: ComparisonColumn }>).detail
    current.onColumnAction?.(columnKey, column)
  })
  const apply = (props: Partial<ComparisonTableOptions>) => {
    if ('columns' in props && props.columns) el.columns = props.columns
    if ('rows' in props && props.rows) el.rows = props.rows
    if ('differencesOnly' in props) el.differencesOnly = props.differencesOnly
    if ('labels' in props) el.labels = props.labels
    if ('label' in props) setAttr(el, 'label', props.label)
    if ('defaultDifferencesOnly' in props) setAttr(el, 'default-differences-only', props.defaultDifferencesOnly)
    if ('highlightedColumn' in props) setAttr(el, 'highlighted-column', props.highlightedColumn)
    if ('collapsibleGroups' in props) setAttr(el, 'collapsible-groups', props.collapsibleGroups)
  }
  apply(initial)
  container.append(el)
  document.body.append(container)
  return {
    container,
    flush: () => Promise.resolve(),
    destroy: () => container.remove(),
    async update(next) { current = { ...current, ...next }; apply(next); await Promise.resolve() },
  }
})

pivotTableContract('Web', async initial => {
  const container = document.createElement('div')
  const el = document.createElement('um-pivot-table') as UmPivotTable
  let current = initial
  el.addEventListener('um-aggregator-change', e => current.onAggregatorChange?.((e as CustomEvent<{ aggregator: PivotAggregatorName }>).detail.aggregator))
  el.addEventListener('um-sort-change', e => current.onSortChange?.((e as CustomEvent<{ sort: PivotSort | null }>).detail.sort))
  el.addEventListener('um-expanded-change', e => current.onExpandedChange?.((e as CustomEvent<{ keys: string[] }>).detail.keys))
  el.addEventListener('um-cell-select', e => current.onCellSelect?.((e as CustomEvent<PivotCellSelection>).detail))
  const apply = (props: Partial<PivotTableOptions>) => {
    if ('data' in props && props.data) el.data = props.data
    if ('rows' in props && props.rows) el.rows = props.rows
    if ('columns' in props) el.columns = props.columns
    if ('aggregator' in props) el.aggregator = props.aggregator
    if ('sort' in props) el.sort = props.sort
    if ('expandedKeys' in props) el.expandedKeys = props.expandedKeys
    if ('defaultExpandedKeys' in props) el.defaultExpandedKeys = props.defaultExpandedKeys
    if ('labels' in props) el.labels = props.labels
    if ('label' in props) setAttr(el, 'label', props.label)
    if ('valueField' in props) setAttr(el, 'value-field', props.valueField)
    if ('defaultAggregator' in props) setAttr(el, 'default-aggregator', props.defaultAggregator)
    if ('locale' in props) setAttr(el, 'locale', props.locale)
    if ('selectableCells' in props) setAttr(el, 'selectable-cells', props.selectableCells)
  }
  apply(initial)
  container.append(el)
  document.body.append(container)
  return {
    container,
    flush: () => Promise.resolve(),
    destroy: () => container.remove(),
    async update(next) { current = { ...current, ...next }; apply(next); await Promise.resolve() },
  }
})

commentThreadContract('Web', async initial => {
  const container = document.createElement('div')
  const el = document.createElement('um-comment-thread') as UmCommentThread
  let current = initial
  el.addEventListener('um-reply', e => current.onReply?.((e as CustomEvent<CommentReplyEvent>).detail))
  el.addEventListener('um-resolve-change', e => current.onResolveChange?.((e as CustomEvent<CommentResolveEvent>).detail))
  el.addEventListener('um-delete', e => current.onDelete?.((e as CustomEvent<{ commentId: string }>).detail.commentId))
  const apply = (props: Partial<CommentThreadOptions>) => {
    if ('comments' in props && props.comments) el.comments = props.comments
    if ('resolved' in props) el.resolved = props.resolved
    if ('labels' in props) el.labels = props.labels
    if ('label' in props) setAttr(el, 'label', props.label)
    if ('defaultResolved' in props) setAttr(el, 'default-resolved', props.defaultResolved)
    if ('allowCommentResolve' in props) setAttr(el, 'allow-comment-resolve', props.allowCommentResolve)
    if ('allowDelete' in props) setAttr(el, 'allow-delete', props.allowDelete)
    if ('readOnly' in props) setAttr(el, 'read-only', props.readOnly)
    if ('disabled' in props) setAttr(el, 'disabled', props.disabled)
  }
  apply(initial)
  container.append(el)
  document.body.append(container)
  return {
    container,
    flush: () => Promise.resolve(),
    destroy: () => container.remove(),
    async update(next) { current = { ...current, ...next }; apply(next); await Promise.resolve() },
  }
})

activityFeedContract('Web', async initial => {
  const container = document.createElement('div')
  const el = document.createElement('um-activity-feed') as UmActivityFeed
  let current = initial
  el.addEventListener('um-filter-change', e => current.onFilterChange?.((e as CustomEvent<{ filter: string | null }>).detail.filter))
  el.addEventListener('um-expanded-groups-change', e => current.onExpandedGroupsChange?.((e as CustomEvent<{ keys: string[] }>).detail.keys))
  el.addEventListener('um-load-more', () => current.onLoadMore?.())
  const apply = (props: Partial<ActivityFeedOptions>) => {
    if ('typeLabels' in props) el.typeLabels = props.typeLabels
    if ('items' in props && props.items) el.items = props.items
    if ('filter' in props) el.filter = props.filter
    if ('expandedGroups' in props) el.expandedGroups = props.expandedGroups
    if ('labels' in props) el.labels = props.labels
    if ('label' in props) setAttr(el, 'label', props.label)
    if ('filterable' in props) setAttr(el, 'filterable', props.filterable)
    if ('groupBy' in props) setAttr(el, 'group-by', props.groupBy)
    if ('groupWindowMs' in props) setAttr(el, 'group-window-ms', props.groupWindowMs)
    if ('timeZone' in props) setAttr(el, 'time-zone', props.timeZone)
    if ('pageSize' in props) setAttr(el, 'page-size', props.pageSize)
    if ('hasMore' in props) setAttr(el, 'has-more', props.hasMore)
    if ('loadingMore' in props) setAttr(el, 'loading-more', props.loadingMore)
  }
  apply(initial)
  container.append(el)
  document.body.append(container)
  return {
    container,
    flush: () => Promise.resolve(),
    destroy: () => container.remove(),
    async update(next) { current = { ...current, ...next }; apply(next); await Promise.resolve() },
  }
})

seatMapContract('Web', async initial => {
  const container = document.createElement('div')
  const el = document.createElement('um-seat-map') as UmSeatMap
  let current = initial
  el.addEventListener('um-selection-change', e => {
    const { ids, items } = (e as CustomEvent<{ ids: string[]; items: SeatMapItem[] }>).detail
    current.onSelectionChange?.(ids, items)
  })
  const apply = (props: Partial<SeatMapOptions>) => {
    if ('items' in props && props.items) el.items = props.items
    if ('zones' in props) el.zones = props.zones
    if ('selectedIds' in props) el.selectedIds = props.selectedIds
    if ('defaultSelectedIds' in props) el.defaultSelectedIds = props.defaultSelectedIds
    if ('labels' in props) el.labels = props.labels
    if ('label' in props) setAttr(el, 'label', props.label)
    if ('stageLabel' in props) setAttr(el, 'stage-label', props.stageLabel)
    if ('maxSelected' in props) setAttr(el, 'max-selected', props.maxSelected)
    if ('required' in props) setAttr(el, 'required', props.required)
    if ('name' in props) setAttr(el, 'name', props.name)
    if ('mode' in props) setAttr(el, 'mode', props.mode)
  }
  apply(initial)
  container.append(el)
  document.body.append(container)
  return {
    container,
    flush: () => Promise.resolve(),
    destroy: () => container.remove(),
    async update(next) { current = { ...current, ...next }; apply(next); await Promise.resolve() },
  }
})
