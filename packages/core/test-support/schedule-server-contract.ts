import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AgendaListOptions } from '../src/agenda-list.js'
import type { EventCalendarOptions } from '../src/event-calendar.js'
import type { GanttChartOptions } from '../src/gantt-chart.js'
import type { ResourcePlannerOptions } from '../src/resource-planner.js'
import type { TimetableOptions } from '../src/timetable.js'
import { renderOnServer } from './server-render.js'

export interface ScheduleServerProps {
  EventCalendar: EventCalendarOptions
  Timetable: TimetableOptions
  AgendaList: AgendaListOptions
  GanttChart: GanttChartOptions
  ResourcePlanner: ResourcePlannerOptions
}
export type ScheduleName = keyof ScheduleServerProps

const lecture = { id: 'lec', title: 'Алгебра <1> & "2"', start: '2026-09-15T09:00:00Z', end: '2026-09-15T10:00:00Z' }
/** The server does not know the reader's time zone, so it writes the hours of its own one. */
const pages: { [Name in ScheduleName]: { props: ScheduleServerProps[Name]; card: string; server: string; browser: string } } = {
  EventCalendar: {
    props: { label: 'Plan', defaultView: 'week', defaultDate: '2026-09-15', today: '2026-09-15', locale: 'en-US', events: [lecture] },
    card: '[data-event-id="lec"]', server: '09:00 AM–10:00 AM', browser: '06:00 PM–07:00 PM',
  },
  AgendaList: {
    props: { label: 'Plan', today: '2026-09-15', locale: 'en-US', events: [lecture] },
    card: '[data-event-id="lec"]', server: '09:00 AM–10:00 AM', browser: '06:00 PM–07:00 PM',
  },
  ResourcePlanner: {
    props: { label: 'Plan', defaultView: 'day', defaultDate: '2026-09-15', today: '2026-09-15', locale: 'en-US', resources: [{ id: 'r', name: 'Room' }], allocations: [{ ...lecture, resourceId: 'r' }] },
    card: '[data-allocation-id="lec"]', server: '09:00 AM–10:00 AM', browser: '06:00 PM–07:00 PM',
  },
  Timetable: {
    props: { label: 'Plan', days: [{ id: 'mon', label: 'Monday' }], periods: [{ id: 'p', number: 1 }], entries: [{ id: 'lec', day: 'mon', period: 'p', title: lecture.title, room: '7' }] },
    card: '[data-entry-id="lec"]', server: '7', browser: '7',
  },
  GanttChart: {
    props: { label: 'Plan', today: '2026-09-15', locale: 'en-US', tasks: [{ id: 'lec', title: lecture.title, start: '2026-09-15', progress: 50 }] },
    card: '[data-task-row="lec"]', server: 'Sep 15, 2026', browser: 'Sep 15, 2026',
  },
}

const scheduleNames = Object.keys(pages) as ScheduleName[]

/** The page of the server has the schedule in it, and the browser goes on with the same elements. */
export function scheduleServerContract(
  adapter: string,
  renderServer: (name: ScheduleName, props: ScheduleServerProps[ScheduleName]) => Promise<string>,
  hydrate?: (name: ScheduleName, props: ScheduleServerProps[ScheduleName], container: HTMLElement) => Promise<() => void | Promise<void>>,
  hasDocument = false,
) {
  describe(`${adapter} schedules from the server`, () => {
    afterEach(() => {
      vi.restoreAllMocks()
      document.body.replaceChildren()
    })

    it.each(scheduleNames)('%s', async name => {
      const page = pages[name]
      const zone = (timeZone: string) => page.server === page.browser ? {} : { timeZone }
      const container = document.createElement('div')
      container.innerHTML = await renderOnServer(() => renderServer(name, { ...page.props, ...zone('UTC') }), hasDocument)
      document.body.append(container)
      const card = container.querySelector<HTMLElement>(page.card)!
      expect(card.textContent).toContain(lecture.title)
      expect(card.textContent).toContain(page.server)
      if (!hydrate) return

      const errors = [vi.spyOn(console, 'error').mockImplementation(() => {}), vi.spyOn(console, 'warn').mockImplementation(() => {})]
      const root = container.querySelector('section')!
      const button = card.querySelector('button')
      const destroy = await hydrate(name, { ...page.props, ...zone('Asia/Tokyo') }, container)
      for (const error of errors) expect(error.mock.calls).toEqual([])
      expect(container.querySelectorAll('section')).toHaveLength(1)
      expect(container.querySelector('section')).toBe(root)
      expect(container.querySelectorAll(page.card)).toHaveLength(1)
      expect(container.querySelector(page.card)).toBe(card)
      expect(card.querySelector('button')).toBe(button)
      expect(card.textContent).toContain(page.browser)
      // The controller works, and is not only a picture.
      card.querySelector<HTMLButtonElement>('[data-schedule-part="menu"], button')!.focus()
      expect(card.contains(document.activeElement)).toBe(true)
      await destroy()
    })
  })
}
