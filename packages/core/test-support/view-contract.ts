import { parsePage, policyHtml } from './trusted-types.js'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ActivityFeedOptions } from '../src/activity-feed.js'
import type { AgendaListOptions } from '../src/agenda-list.js'
import type { CodeBlockOptions } from '../src/code-block.js'
import type { CommentThreadOptions } from '../src/comment-thread.js'
import type { ComparisonTableOptions } from '../src/comparison-table.js'
import type { EventCalendarOptions } from '../src/event-calendar.js'
import type { ExpandableTextOptions } from '../src/expandable-text.js'
import type { FlowDiagramOptions } from '../src/flow-diagram.js'
import type { FormulaViewerOptions } from '../src/formula-viewer.js'
import type { GanttChartOptions } from '../src/gantt-chart.js'
import type { JsonViewerOptions } from '../src/json-viewer.js'
import type { LogViewerOptions } from '../src/log-viewer.js'
import type { MarkdownViewerOptions } from '../src/markdown-viewer.js'
import type { OrgChartOptions } from '../src/org-chart.js'
import type { PivotTableOptions } from '../src/pivot-table.js'
import type { ResourcePlannerOptions } from '../src/resource-planner.js'
import type { MenubarOptions } from '../src/menubar.js'
import type { RangeSliderOptions } from '../src/range-slider.js'
import type { EditableTextOptions } from '../src/editable-text.js'
import type { RichSelectOptions } from '../src/rich-select.js'
import type { SeatMapOptions } from '../src/seat-map.js'
import type { TimetableOptions } from '../src/timetable.js'
import type { VirtualTableOptions } from '../src/virtual-table.js'
import { renderOnServer } from './server-render.js'

/** Every component whose content a core controller describes with `view.ts`. */
export interface ViewComponents {
  ActivityFeed: ActivityFeedOptions
  AgendaList: AgendaListOptions
  CodeBlock: CodeBlockOptions
  CommentThread: CommentThreadOptions
  ComparisonTable: ComparisonTableOptions
  EventCalendar: EventCalendarOptions
  ExpandableText: ExpandableTextOptions
  FlowDiagram: FlowDiagramOptions
  FormulaViewer: FormulaViewerOptions
  GanttChart: GanttChartOptions
  JsonViewer: JsonViewerOptions
  LogViewer: LogViewerOptions
  MarkdownViewer: MarkdownViewerOptions
  OrgChart: OrgChartOptions
  PivotTable: PivotTableOptions
  ResourcePlanner: ResourcePlannerOptions
  Menubar: MenubarOptions
  RangeSlider: RangeSliderOptions
  EditableText: EditableTextOptions
  RichSelect: RichSelectOptions
  SeatMap: SeatMapOptions
  Timetable: TimetableOptions
  VirtualTable: VirtualTableOptions
}
export type ViewComponentName = keyof ViewComponents

interface LiveView {
  update: (props: object) => Promise<void>
  flush: () => Promise<void>
  destroy: () => void | Promise<void>
}

export interface ViewHarness {
  mount: (name: ViewComponentName, props: object) => Promise<LiveView & { container: HTMLElement }>
  /** Missing where the adapter has no server renderer. */
  render?: (name: ViewComponentName, props: object) => string | Promise<string>
  /** Angular renders on a server with a document of its own. */
  serverHasDocument?: boolean
  /** Starts the framework on the page of the server. */
  hydrate?: (container: HTMLElement, name: ViewComponentName, props: object) => Promise<LiveView>
}

/** Markup in the data of an application. It must stay text everywhere. */
const attack = '<img src=x onerror=alert(1)>'
const day = '2026-09-15'
const event = { id: 'e', title: attack, start: `${day}T09:00:00Z`, end: `${day}T10:00:00Z` }
const planner: ResourcePlannerOptions = {
  label: 'Plan', defaultView: 'day', defaultDate: day, today: day, locale: 'en-US', timeZone: 'UTC',
  resources: [{ id: 'r', name: 'Room 1', group: 'Rooms' }, { id: 's', name: 'Olena', group: 'Staff' }],
  allocations: [{ ...event, resourceId: 'r' }],
}
const thread: CommentThreadOptions = { label: 'Review', comments: [{ id: 'c', author: 'Olena', body: attack }] }
const log: LogViewerOptions = { label: 'Log', entries: [{ id: '1', level: 'warn', message: attack }, { id: '2', level: 'info', message: 'Ready' }] }

const samples: ViewComponents = {
  ActivityFeed: { label: 'History', items: [{ id: 'a', type: 'edit', actor: 'Olena', summary: attack, time: '09:00' }] },
  AgendaList: { label: 'Plan', today: day, locale: 'en-US', timeZone: 'UTC', events: [event] },
  CodeBlock: { label: 'Code', code: `const a = 1\n${attack}`, language: 'ts', markedLines: [1] },
  CommentThread: thread,
  ComparisonTable: { label: 'Plans', columns: [{ key: 'a', label: 'A' }, { key: 'b', label: 'B' }], rows: [{ key: 'r', label: attack, values: { a: true, b: '5' } }] },
  EventCalendar: { label: 'Plan', defaultView: 'week', defaultDate: day, today: day, locale: 'en-US', timeZone: 'UTC', events: [event] },
  ExpandableText: { label: 'News', text: `${attack} and more words`, maxChars: 40 },
  FlowDiagram: { label: 'Route', nodes: [{ id: 'n', label: attack }, { id: 'm', label: 'End' }], edges: [{ from: 'n', to: 'm' }] },
  FormulaViewer: { formula: `\\text{${attack}} + \\frac{a}{b}`, showSourceToggle: true },
  GanttChart: { label: 'Plan', today: day, locale: 'en-US', tasks: [{ id: 't', title: attack, start: day, progress: 50 }, { id: 'u', title: 'Next', start: '2026-09-17', dependencies: ['t'] }] },
  JsonViewer: { label: 'Data', value: { text: attack, list: [1, null] }, searchable: true },
  LogViewer: log,
  MarkdownViewer: { content: `# Report\n\n${attack}\n\n- [x] done\n\n| a |\n|:-:|\n| 1 |` },
  OrgChart: { label: 'Team', searchable: true, items: [{ value: 'o', label: attack, children: [{ value: 'p', label: 'Taras' }] }] },
  PivotTable: { label: 'Students', data: [{ faculty: attack, term: '1', count: 3 }], rows: ['faculty'], columns: ['term'], valueField: 'count', aggregator: 'avg' },
  ResourcePlanner: planner,
  Menubar: { label: 'Document', items: [{ key: 'file', label: attack, items: [{ key: 'new', label: 'New' }] }, { key: 'help', label: 'Help', disabled: true, items: [] }] },
  RangeSlider: { label: 'Price', description: attack, showValue: true, defaultValue: [20, 80], startName: 'from', endName: 'to', locale: 'en-US' },
  EditableText: { label: 'Course name', description: attack, name: 'course', required: true, defaultValue: attack },
  RichSelect: {
    label: 'Person', name: 'person', required: true, clearable: true, selectionMode: 'multiple', defaultSelectedKeys: ['a', 'b'],
    options: [{ value: 'a', label: attack, description: attack, group: 'Staff' }, { value: 'b', label: 'Taras', badge: 'T' }],
  },
  SeatMap: { label: 'Hall', name: 'seat', required: true, defaultSelectedIds: ['a'], items: [{ id: 'a', label: attack, x: 1, y: 1 }, { id: 'b', label: 'B', x: 2, y: 1, status: 'occupied' }] },
  Timetable: {
    label: 'Lessons', days: [{ id: 'mon', label: 'Monday' }], periods: [{ id: 'p', number: 1 }], room: '7',
    entries: [{ id: 'l', day: 'mon', period: 'p', title: attack, room: '7' }, { id: 'k', day: 'mon', period: 'p', title: 'Physics', room: '8' }],
  },
  VirtualTable: {
    label: 'People', selectionMode: 'multiple', defaultSelectedKeys: ['a'], rowCount: 3, locale: 'en-US',
    columns: [{ key: 'name', label: 'Name' }, { key: 'score', label: 'Score', sortable: true, align: 'end' }],
    rows: [{ id: 'a', name: attack, score: 1200 }, { id: 'b', name: 'Taras', score: 7 }],
  },
}
const names = Object.keys(samples) as ViewComponentName[]

const rootOf = (container: Element, name: ViewComponentName) =>
  container.querySelector<HTMLElement>(`.${name.replace(/(?<!^)[A-Z]/g, letter => `-${letter}`).toLowerCase()}, .gantt, .planner`)!

/**
 * Markup for comparing a server with a browser. It leaves out what only one side can know: comments and marks of a framework,
 * generated ids, and whether the browser can find hidden text.
 */
function markup(element: Element): string {
  const copy = element.cloneNode(true) as Element
  const comments = document.createTreeWalker(copy, NodeFilter.SHOW_COMMENT)
  const found: Comment[] = []
  while (comments.nextNode()) found.push(comments.currentNode as Comment)
  for (const comment of found) comment.remove()
  for (const item of [copy, ...copy.querySelectorAll('*')]) {
    for (const name of ['id', 'aria-controls', 'aria-describedby', '_hk']) item.removeAttribute(name)
    if (item.getAttribute('hidden') === 'until-found') item.setAttribute('hidden', '')
    // One spelling of the same declarations.
    if (item.hasAttribute('style')) item.setAttribute('style', [...(item as HTMLElement).style].map(name => `${name}:${(item as HTMLElement).style.getPropertyValue(name)}`).sort().join(';'))
    const attributes = [...item.attributes].map(({ name, value }) => [name, value] as const).sort(([a], [b]) => a < b ? -1 : 1)
    for (const [name] of attributes) item.removeAttribute(name)
    for (const [name, value] of attributes) item.setAttribute(name, value)
  }
  copy.normalize()
  return copy.outerHTML
}

/** What `view.ts` promises to every adapter: one description, the same page everywhere, and updates that disturb nobody. */
export function viewContract(adapter: string, { mount, render, hydrate, serverHasDocument }: ViewHarness) {
  describe(`${adapter} components with a core view`, () => {
    let view: LiveView | undefined
    let complaints: ReturnType<typeof vi.spyOn>[] = []
    beforeEach(() => {
      policyHtml.length = 0
      complaints = [vi.spyOn(console, 'error').mockImplementation(() => {}), vi.spyOn(console, 'warn').mockImplementation(() => {})]
    })
    afterEach(async () => {
      await view?.destroy()
      view = undefined
      document.body.replaceChildren()
      vi.restoreAllMocks()
    })
    const expectNoComplaints = () => expect(complaints.flatMap(spy => spy.mock.calls)).toEqual([])
    const expectSafe = (container: Element) => {
      expect(container.querySelector('img')).toBeNull()
      expect(container.textContent).toContain(attack)
      expect(policyHtml.filter(html => html.includes('onerror'))).toEqual([])
    }

    it.each(names)('%s needs no HTML from a string, and shows markup in the data as text', async name => {
      const live = await mount(name, samples[name])
      view = live
      await live.flush()
      expectSafe(live.container)
      await live.update({ label: 'Another name' })
      expectSafe(live.container)
      expectNoComplaints()
    })

    if (render) {
      it.each(names)('%s is the same in the HTML of a server and in a browser', async name => {
        const page = document.createElement('div')
        parsePage(page, await renderOnServer(() => render(name, samples[name]), serverHasDocument))
        expectSafe(page)
        const live = await mount(name, samples[name])
        view = live
        await live.flush()
        expect(markup(rootOf(page, name))).toBe(markup(rootOf(live.container, name)))
        expectNoComplaints()
      })
    }

    const start = async (name: ViewComponentName, from: 'mounted' | 'server', props: object = samples[name]) => {
      if (from === 'mounted') {
        const live = await mount(name, props)
        view = live
        await live.flush()
        return { container: live.container, live }
      }
      const container = document.createElement('div')
      parsePage(container, await renderOnServer(() => render!(name, props), serverHasDocument))
      document.body.append(container)
      return { container, live: undefined }
    }
    const connect = async (container: HTMLElement, live: LiveView | undefined, name: ViewComponentName, props: object = samples[name]) => {
      if (live) return live
      view = await hydrate!(container, name, props)
      await view.flush()
      return view
    }

    if (render && hydrate) {
      it.each(names)('%s goes on with the elements of the server', async name => {
        const { container } = await start(name, 'server')
        const root = rootOf(container, name)
        const elements = [...root.querySelectorAll('*')]
        const before = markup(root)
        await connect(container, undefined, name)
        expect(rootOf(container, name)).toBe(root)
        expect([...root.querySelectorAll('*')].filter(element => !element.matches('[popover]'))).toEqual(elements.filter(element => !element.matches('[popover]')))
        expect(markup(root)).toBe(before)
        expectNoComplaints()
      })

      it('corrects a page that another time zone put on another day, without touching the rest of the page', async () => {
        const late = { ...event, start: `${day}T20:00:00Z`, end: `${day}T21:00:00Z` }
        const props = { ...samples.EventCalendar, events: [late, { ...event, id: 'f', title: 'Other' }] }
        const { container } = await start('EventCalendar', 'server', props)
        const root = rootOf(container, 'EventCalendar')
        const days = [...root.querySelectorAll('.event-calendar-day-column')]
        await connect(container, undefined, 'EventCalendar', { ...props, timeZone: 'Asia/Tokyo' })
        expect(rootOf(container, 'EventCalendar')).toBe(root)
        expect([...root.querySelectorAll('.event-calendar-day-column')]).toEqual(days)
        const card = root.querySelectorAll<HTMLElement>('[data-event-id="e"]')
        expect(card).toHaveLength(1)
        expect(card[0]!.closest<HTMLElement>('[data-drop-day]')!.dataset.dropDay).toBe('2026-09-16')
        expectNoComplaints()
      })
    }

    describe.each(render && hydrate ? ['mounted', 'server'] as const : ['mounted'] as const)('when it was %s first', from => {
      /** Types and selects before the controller of a server page is there, then changes the data. */
      const type = (field: HTMLInputElement | HTMLTextAreaElement) => {
        field.focus()
        field.value = 'rea'
        field.setSelectionRange(1, 2)
        if (from === 'mounted') field.dispatchEvent(new Event('input', { bubbles: true }))
      }
      const expectTyped = (field: HTMLInputElement | HTMLTextAreaElement) => {
        expect(document.activeElement).toBe(field)
        expect([field.value, field.selectionStart, field.selectionEnd]).toEqual(['rea', 1, 2])
      }

      it('keeps focus and typed text of a viewer when new data comes', async () => {
        const { container, live } = await start('LogViewer', from)
        const field = container.querySelector('input')!
        type(field)
        const current = await connect(container, live, 'LogViewer')
        await current.flush()
        const row = [...container.querySelectorAll('.log-viewer-row')].find(item => item.textContent!.includes('Ready'))
        await current.update({ entries: [{ id: '0', level: 'info', message: 'Already' }, ...log.entries!] })
        expect(container.querySelector('input')).toBe(field)
        expectTyped(field)
        expect(container.querySelectorAll('.log-viewer-row')).toHaveLength(2)
        expect(row!.isConnected).toBe(true)
      })

      it('keeps focus, typed text, and selected text of a discussion when new data comes', async () => {
        const { container, live } = await start('CommentThread', from)
        const field = container.querySelector('textarea')!
        type(field)
        const current = await connect(container, live, 'CommentThread')
        const comments = [{ id: 'n', author: 'Taras', body: 'New' }, ...thread.comments!]
        await current.update({ comments, resolved: false })
        expect(container.querySelectorAll('article')).toHaveLength(2)
        expect(container.querySelector('textarea')).toBe(field)
        expectTyped(field)

        field.blur()
        const text = container.querySelector('[data-comment-id="c"] .comment-thread-text')!.firstChild!
        document.getSelection()!.setBaseAndExtent(text, 1, text, 4)
        await current.update({ comments: [comments[1]!, comments[0]!] })
        await current.update({ comments })
        expect(document.getSelection()!.toString()).toBe('img')
        expect(document.getSelection()!.anchorNode).toBe(text)
        document.getSelection()!.removeAllRanges()
      })

      it('keeps focus and the elements of a schedule when new data comes', async () => {
        const { container, live } = await start('ResourcePlanner', from)
        const card = container.querySelector('[data-allocation-id="e"]')!
        const button = card.querySelector<HTMLButtonElement>('.planner-allocation-btn')!
        button.focus()
        const current = await connect(container, live, 'ResourcePlanner')
        await current.update({ allocations: [{ ...event, id: 'b', title: 'Before', start: `${day}T08:00:00Z`, resourceId: 'r' }, ...planner.allocations!] })
        expect(container.querySelectorAll('[data-allocation-id]')).toHaveLength(2)
        expect(container.querySelector('[data-allocation-id="e"]')).toBe(card)
        expect(document.activeElement).toBe(button)

        const group = container.querySelector('select')!
        group.focus()
        group.value = 'Staff'
        group.dispatchEvent(new Event('change', { bubbles: true }))
        await current.update({ label: 'Rooms and staff' })
        expect(container.querySelector('select')).toBe(group)
        expect(group.value).toBe('Staff')
        expect(document.activeElement).toBe(group)
        expect(container.querySelectorAll('[data-resource-row]')).toHaveLength(1)
      })
    })
  })
}
