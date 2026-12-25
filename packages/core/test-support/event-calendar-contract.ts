import { afterEach, describe, expect, it, vi } from 'vitest'
import type { EventCalendarMoveEvent, EventCalendarOptions } from '../src/event-calendar.js'
import type { ScheduleEvent } from '../src/event-layout.js'
import { moveScheduleEvent } from '../src/event-layout.js'
import { scheduleMovesContract } from './schedule-moves-contract.js'

export interface EventCalendarTestView {
  container: HTMLElement
  update: (props: Partial<EventCalendarOptions>) => Promise<void>
  flush: () => Promise<void>
  destroy: () => void | Promise<void>
}

export const sampleCalendarEvents: ScheduleEvent[] = [
  { id: 'conf', title: 'Осіння конференція', start: '2026-09-14', end: '2026-09-16', allDay: true, color: 'secondary' },
  { id: 'lec', title: 'Лекція з алгебри', start: '2026-09-15T09:00', end: '2026-09-15T11:00', color: 'primary' },
  { id: 'sem', title: 'Семінар', start: '2026-09-15T09:30', end: '2026-09-15T10:30', color: 'success' },
  { id: 'night', title: 'Нічний хакатон', start: '2026-09-15T22:00', end: '2026-09-16T02:00', color: 'warning' },
]

export function eventCalendarContract(
  adapter: string,
  mount: (props: EventCalendarOptions) => Promise<EventCalendarTestView>,
) {
  describe(`${adapter} EventCalendar runtime`, () => {
    let view: EventCalendarTestView

    afterEach(async () => {
      await view?.destroy()
      document.body.replaceChildren()
    })

    const setup = async (props: Partial<EventCalendarOptions> = {}) => {
      view = await mount({
        label: 'Academic calendar',
        events: sampleCalendarEvents,
        defaultDate: '2026-09-15',
        today: '2026-09-15',
        defaultView: 'week',
        firstDayOfWeek: 'mon',
        locale: 'en-US',
        timeZone: 'Europe/Kyiv',
        ...props,
      })
      await view.flush()
    }

    it('renders named region, overlapping lanes, all-day spans, and overnight splits', async () => {
      await setup()
      const root = view.container.querySelector<HTMLElement>('section.event-calendar')!
      expect(root.getAttribute('aria-label')).toBe('Academic calendar')

      const allDay = view.container.querySelector<HTMLElement>('[data-event-id="conf"]')!
      expect(allDay.dataset.allDay).toBe('true')

      const lec = view.container.querySelector<HTMLElement>('[data-event-id="lec"]')!
      const sem = view.container.querySelector<HTMLElement>('[data-event-id="sem"]')!
      expect(lec.dataset.lanes).toBe('2')
      expect(sem.dataset.lanes).toBe('2')
      expect(lec.dataset.lane).not.toBe(sem.dataset.lane)

      const overnightSegs = [...view.container.querySelectorAll<HTMLElement>('[data-event-id="night"]')]
      expect(overnightSegs).toHaveLength(2)
      expect(overnightSegs[0]!.dataset.continuesAfter).toBe('true')
      expect(overnightSegs[1]!.dataset.continuesBefore).toBe('true')
    })

    it('switches views (month/week/day) uncontrolled and respects controlled view/date', async () => {
      const onViewChange = vi.fn()
      const onDateChange = vi.fn()
      await setup({ onViewChange, onDateChange })

      view.container.querySelector<HTMLButtonElement>('[data-view-mode="month"]')!.click()
      await view.flush()
      expect(onViewChange).toHaveBeenCalledWith('month')
      expect(view.container.querySelector('.event-calendar-month')).not.toBeNull()

      view.container.querySelector<HTMLButtonElement>('[data-nav="next"]')!.click()
      await view.flush()
      expect(onDateChange).toHaveBeenCalledWith('2026-10-15')

      // Controlled view refuses local switch until parent updates
      await view.update({ view: 'week' })
      view.container.querySelector<HTMLButtonElement>('[data-view-mode="day"]')!.click()
      await view.flush()
      expect(onViewChange).toHaveBeenLastCalledWith('day')
      expect(view.container.querySelector<HTMLElement>('section.event-calendar')!.dataset.view).toBe('week')
    })

    it('supports rescheduling via both keyboard lift/arrows/drop and action menu buttons', async () => {
      const onEventMove = vi.fn()
      const onSelectEvent = vi.fn()
      await setup({ onEventMove, onSelectEvent, stepMinutes: 30 })

      // Select event
      view.container.querySelector<HTMLButtonElement>('[data-event-id="lec"] .event-calendar-event-btn')!.click()
      expect(onSelectEvent).toHaveBeenCalledWith(expect.objectContaining({ id: 'lec' }))

      // Keyboard move: click handle to lift, ArrowRight (+1 day), ArrowDown (+30 min), Enter to drop
      const handle = view.container.querySelector<HTMLButtonElement>('[data-calendar-handle="lec"]')!
      handle.focus()
      handle.click()
      await view.flush()
      expect(view.container.querySelector<HTMLElement>('[data-calendar-handle="lec"]')!.getAttribute('aria-pressed')).toBe('true')

      const root = view.container.querySelector<HTMLElement>('section.event-calendar')!
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
      await view.flush()

      expect(onEventMove).toHaveBeenCalledWith({
        eventId: 'lec',
        start: '2026-09-16T09:30',
        end: '2026-09-16T11:30',
        allDay: false,
      })

      // Menu button alternative
      const trigger = view.container.querySelector<HTMLButtonElement>('[data-calendar-menu-trigger="lec"]')!
      trigger.click()
      await view.flush()
      const laterBtn = view.container.querySelector<HTMLButtonElement>('.event-calendar-menu [data-action="later"]')!
      expect(laterBtn).not.toBeNull()
      laterBtn.click()
      await view.flush()
      expect(onEventMove).toHaveBeenLastCalledWith({
        eventId: 'lec',
        start: '2026-09-15T09:30',
        end: '2026-09-15T11:30',
        allDay: false,
      })
    })

    it('hides move controls in readOnly mode and cleans up listeners on destroy', async () => {
      await setup({ readOnly: true })
      expect(view.container.querySelector('[data-calendar-handle]')).toBeNull()
      expect(view.container.querySelector('[data-calendar-menu-trigger]')).toBeNull()

      await view.destroy()
      expect(document.querySelector('[data-um-announcer]')).toBeNull()
    })

    scheduleMovesContract<Partial<EventCalendarOptions>, EventCalendarMoveEvent>({
      setup,
      view: () => view,
      onMove: onEventMove => ({ onEventMove }),
      accept: move => ({ events: moveScheduleEvent(sampleCalendarEvents, move.eventId, move) }),
      refresh: () => ({ events: [...sampleCalendarEvents.map(event => ({ ...event })), { id: 'new', title: 'New', start: '2026-09-18T12:00' }] }),
      remove: () => ({ events: sampleCalendarEvents.filter(({ id }) => id !== 'lec') }),
      control: '[data-calendar-handle="lec"]',
      keys: ['ArrowRight', 'ArrowDown'],
      title: 'Лекція з алгебри',
      from: 'Tuesday, September 15, 09:00 AM – 11:00 AM',
      to: 'Wednesday, September 16, 09:30 AM – 11:30 AM',
    })
  })
}
