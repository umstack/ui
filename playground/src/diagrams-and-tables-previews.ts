import type {
  UmActivityFeed,
  UmCommentThread,
  UmComparisonTable,
  UmFlowDiagram,
  UmOrgChart,
  UmPivotTable,
  UmSeatMap,
} from '@umstack/web'
import {
  activityFeedData,
  addComment,
  commentThreadData,
  comparisonTableData,
  flowDiagramData,
  orgChartData,
  pivotTableData,
  removeComment,
  seatMapData,
} from './diagrams-and-tables-data'
import type { DiagramsTablesSlug } from './remix-diagrams-and-tables'
import { getContentLocale } from './i18n'
import { section, showcase } from './showcase'

const titles = {
  en: {
    interactive: 'Interactive demo',
    horizontal: 'Horizontal orientation',
    floorPlan: 'Floor plan mode',
    rtl: 'RTL',
  },
  uk: {
    interactive: 'Інтерактивна демонстрація',
    horizontal: 'Горизонтальне розташування',
    floorPlan: 'Режим плану приміщення',
    rtl: 'Справа наліво',
  },
}

function mountRemixAsync(target: HTMLElement, slug: DiagramsTablesSlug): () => void {
  let disposed = false
  let dispose: (() => void) | undefined
  void import('./remix-diagrams-and-tables').then(({ mountRemixDiagramOrTable }) => {
    if (!disposed) dispose = mountRemixDiagramOrTable(target, slug)
  })
  return () => {
    disposed = true
    dispose?.()
  }
}

export function orgChartPreview(c: HTMLElement) {
  const loc = getContentLocale()
  const data = orgChartData[loc]
  const h = titles[loc]
  c.innerHTML = showcase(
    section(h.interactive, '<div data-slot="main" style="inline-size:100%"></div>'),
    section(h.horizontal, '<div data-slot="horiz" style="inline-size:100%"></div>'),
    section(h.rtl, '<div dir="rtl" data-slot="rtl" style="inline-size:100%"></div>'),
    section('Remix', '<div data-slot="remix" style="inline-size:100%"></div>'),
  )
  const main = document.createElement('um-org-chart') as UmOrgChart
  main.setAttribute('label', data.label)
  main.labels = data.labels
  main.setAttribute('searchable', '')
  main.items = data.items
  c.querySelector('[data-slot="main"]')!.append(main)

  const horiz = document.createElement('um-org-chart') as UmOrgChart
  horiz.setAttribute('label', data.label)
  horiz.labels = data.labels
  horiz.setAttribute('orientation', 'horizontal')
  horiz.items = data.items
  c.querySelector('[data-slot="horiz"]')!.append(horiz)

  const rtl = document.createElement('um-org-chart') as UmOrgChart
  rtl.setAttribute('label', data.label)
  rtl.labels = data.labels
  rtl.items = data.items
  c.querySelector('[data-slot="rtl"]')!.append(rtl)

  return mountRemixAsync(c.querySelector('[data-slot="remix"]')!, 'org-chart')
}

export function flowDiagramPreview(c: HTMLElement) {
  const loc = getContentLocale()
  const data = flowDiagramData[loc]
  const h = titles[loc]
  c.innerHTML = showcase(
    section(h.interactive, '<div data-slot="main" style="inline-size:100%"></div>'),
    section(h.rtl, '<div dir="rtl" data-slot="rtl" style="inline-size:100%"></div>'),
    section('Remix', '<div data-slot="remix" style="inline-size:100%"></div>'),
  )
  for (const slot of ['main', 'rtl']) {
    const el = document.createElement('um-flow-diagram') as UmFlowDiagram
    el.setAttribute('label', data.label)
    el.labels = data.labels
    el.setAttribute('default-selected-node-id', 'legal')
    el.nodes = data.nodes
    el.edges = data.edges
    c.querySelector(`[data-slot="${slot}"]`)!.append(el)
  }
  return mountRemixAsync(c.querySelector('[data-slot="remix"]')!, 'flow-diagram')
}

export function comparisonTablePreview(c: HTMLElement) {
  const loc = getContentLocale()
  const data = comparisonTableData[loc]
  const h = titles[loc]
  c.innerHTML = showcase(
    section(h.interactive, '<div data-slot="main" style="inline-size:100%"></div><output data-slot="out" aria-live="polite"></output>'),
    section(h.rtl, '<div dir="rtl" data-slot="rtl" style="inline-size:100%"></div>'),
    section('Remix', '<div data-slot="remix" style="inline-size:100%"></div>'),
  )
  const el = document.createElement('um-comparison-table') as UmComparisonTable
  el.setAttribute('label', data.label)
  el.labels = data.labels
  el.setAttribute('collapsible-groups', '')
  el.columns = data.columns
  el.rows = data.rows
  const out = c.querySelector<HTMLOutputElement>('[data-slot="out"]')!
  el.addEventListener('um-column-action', event => {
    const { column } = (event as CustomEvent<{ column: { label: string } }>).detail
    out.textContent = loc === 'uk' ? `Обрано тариф: ${column.label}` : `Selected plan: ${column.label}`
  })
  c.querySelector('[data-slot="main"]')!.append(el)

  const rtl = document.createElement('um-comparison-table') as UmComparisonTable
  rtl.setAttribute('label', data.label)
  rtl.labels = data.labels
  rtl.columns = data.columns
  rtl.rows = data.rows
  c.querySelector('[data-slot="rtl"]')!.append(rtl)

  return mountRemixAsync(c.querySelector('[data-slot="remix"]')!, 'comparison-table')
}

export function pivotTablePreview(c: HTMLElement) {
  const loc = getContentLocale()
  const data = pivotTableData[loc]
  const h = titles[loc]
  c.innerHTML = showcase(
    section(h.interactive, '<div data-slot="main" style="inline-size:100%"></div>'),
    section(h.rtl, '<div dir="rtl" data-slot="rtl" style="inline-size:100%"></div>'),
    section('Remix', '<div data-slot="remix" style="inline-size:100%"></div>'),
  )
  for (const slot of ['main', 'rtl']) {
    const el = document.createElement('um-pivot-table') as UmPivotTable
    el.setAttribute('label', data.label)
    el.labels = data.labels
    el.setAttribute('value-field', data.valueField)
    el.setAttribute('locale', data.locale)
    el.data = data.data
    el.rows = data.rows
    el.columns = data.columns
    el.defaultExpandedKeys = [String(data.data[0]?.faculty ?? '')]
    c.querySelector(`[data-slot="${slot}"]`)!.append(el)
  }
  return mountRemixAsync(c.querySelector('[data-slot="remix"]')!, 'pivot-table')
}

export function commentThreadPreview(c: HTMLElement) {
  const loc = getContentLocale()
  const data = commentThreadData[loc]
  const h = titles[loc]
  c.innerHTML = showcase(
    section(h.interactive, '<div data-slot="main" style="inline-size:100%"></div>'),
    section(h.rtl, '<div dir="rtl" data-slot="rtl" style="inline-size:100%"></div>'),
    section('Remix', '<div data-slot="remix" style="inline-size:100%"></div>'),
  )
  let comments = data.comments
  const el = document.createElement('um-comment-thread') as UmCommentThread
  el.setAttribute('label', data.label)
  el.labels = data.labels
  el.comments = comments
  el.addEventListener('um-reply', event => {
    const { parentId, body } = (event as CustomEvent<{ parentId: string | null; body: string }>).detail
    comments = addComment(comments, parentId, body, loc)
    el.comments = comments
  })
  el.setAttribute('allow-delete', '')
  el.addEventListener('um-delete', event => {
    comments = removeComment(comments, (event as CustomEvent<{ commentId: string }>).detail.commentId)
    el.comments = comments
  })
  c.querySelector('[data-slot="main"]')!.append(el)

  const rtl = document.createElement('um-comment-thread') as UmCommentThread
  rtl.setAttribute('label', data.label)
  rtl.labels = data.labels
  rtl.comments = data.comments
  c.querySelector('[data-slot="rtl"]')!.append(rtl)

  return mountRemixAsync(c.querySelector('[data-slot="remix"]')!, 'comment-thread')
}

export function activityFeedPreview(c: HTMLElement) {
  const loc = getContentLocale()
  const data = activityFeedData[loc]
  const h = titles[loc]
  c.innerHTML = showcase(
    section(h.interactive, '<div data-slot="main" style="inline-size:100%"></div>'),
    section(h.rtl, '<div dir="rtl" data-slot="rtl" style="inline-size:100%"></div>'),
    section('Remix', '<div data-slot="remix" style="inline-size:100%"></div>'),
  )
  for (const slot of ['main', 'rtl']) {
    const el = document.createElement('um-activity-feed') as UmActivityFeed
    el.setAttribute('label', data.label)
    el.labels = data.labels
    el.setAttribute('filterable', '')
    el.typeLabels = data.typeLabels
    el.items = data.items
    c.querySelector(`[data-slot="${slot}"]`)!.append(el)
  }
  return mountRemixAsync(c.querySelector('[data-slot="remix"]')!, 'activity-feed')
}

export function seatMapPreview(c: HTMLElement) {
  const loc = getContentLocale()
  const data = seatMapData[loc]
  const h = titles[loc]
  c.innerHTML = showcase(
    section(h.interactive, '<div data-slot="main" style="inline-size:100%"></div>'),
    section(h.floorPlan, '<div data-slot="floor" style="inline-size:100%"></div>'),
    section(h.rtl, '<div dir="rtl" data-slot="rtl" style="inline-size:100%"></div>'),
    section('Remix', '<div data-slot="remix" style="inline-size:100%"></div>'),
  )
  const seats = document.createElement('um-seat-map') as UmSeatMap
  seats.setAttribute('label', data.label)
  seats.labels = data.labels
  seats.setAttribute('stage-label', data.stageLabel)
  seats.setAttribute('max-selected', '4')
  seats.items = data.items
  seats.defaultSelectedIds = ['a1']
  c.querySelector('[data-slot="main"]')!.append(seats)

  const floor = document.createElement('um-seat-map') as UmSeatMap
  floor.setAttribute('label', data.floorLabel)
  floor.labels = data.labels
  floor.setAttribute('mode', 'floor-plan')
  floor.setAttribute('selection-mode', 'single')
  floor.zones = data.floorZones
  floor.items = data.floorItems
  c.querySelector('[data-slot="floor"]')!.append(floor)

  const rtl = document.createElement('um-seat-map') as UmSeatMap
  rtl.setAttribute('label', data.label)
  rtl.labels = data.labels
  rtl.setAttribute('stage-label', data.stageLabel)
  rtl.items = data.items
  c.querySelector('[data-slot="rtl"]')!.append(rtl)

  return mountRemixAsync(c.querySelector('[data-slot="remix"]')!, 'seat-map')
}
