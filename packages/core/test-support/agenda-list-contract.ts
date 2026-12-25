import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AgendaListMoveEvent, AgendaListOptions } from '../src/agenda-list.js'
import type { ScheduleEvent } from '../src/event-layout.js'
import { moveScheduleEvent } from '../src/event-layout.js'
import { scheduleMovesContract } from './schedule-moves-contract.js'

export interface AgendaListTestView {
  container: HTMLElement
  update: (props: Partial<AgendaListOptions>) => Promise<void>
  flush: () => Promise<void>
  destroy: () => void | Promise<void>
}

export const sampleAgendaEvents: ScheduleEvent[] = [
  { id: 'all', title: 'Реєстрація учасників', start: '2026-09-15', end: '2026-09-16', allDay: true, color: 'secondary' },
  { id: 'lec', title: 'Вступна лекція', start: '2026-09-15T10:00', end: '2026-09-15T11:30', location: 'Room 101' },
  { id: 'over', title: 'Нічний запуск', start: '2026-09-15T23:00', end: '2026-09-16T01:30', color: 'warning' },
]

export function agendaListContract(
  adapter: string,
  mount: (props: AgendaListOptions) => Promise<AgendaListTestView>,
) {
  describe(`${adapter} AgendaList runtime`, () => {
    let view: AgendaListTestView

    afterEach(async () => {
      await view?.destroy()
      document.body.replaceChildren()
    })

    const setup = async (props: Partial<AgendaListOptions> = {}) => {
      view = await mount({
        label: 'Upcoming agenda',
        events: sampleAgendaEvents,
        today: '2026-09-15',
        locale: 'en-US',
        timeZone: 'UTC',
        ...props,
      })
      await view.flush()
    }

    it('groups events by day with all-day first, marks today, and splits overnight events', async () => {
      await setup()
      const root = view.container.querySelector<HTMLElement>('section.agenda-list')!
      expect(root.getAttribute('aria-label')).toBe('Upcoming agenda')

      const days = [...view.container.querySelectorAll<HTMLElement>('.agenda-list-day')]
      expect(days.map(d => d.dataset.date)).toEqual(['2026-09-15', '2026-09-16'])
      expect(days[0]!.dataset.today).toBe('true')
      expect(days[0]!.querySelector('.agenda-list-today-badge')!.textContent).toBe('Today')

      const day1Items = [...days[0]!.querySelectorAll<HTMLElement>('.agenda-list-item')]
      expect(day1Items.map(i => i.dataset.eventId)).toEqual(['all', 'lec', 'over'])
      expect(day1Items[0]!.querySelector('.agenda-list-item-time')!.textContent).toBe('All day')

      const day2Items = [...days[1]!.querySelectorAll<HTMLElement>('.agenda-list-item')]
      expect(day2Items.map(i => i.dataset.eventId)).toEqual(['all', 'over'])
      expect(day2Items[1]!.textContent).toContain('Continues from previous day')
    })

    it('supports keyboard ArrowUp/ArrowDown navigation, selection, and day-shift buttons', async () => {
      const onSelectEvent = vi.fn()
      const onEventMove = vi.fn()
      await setup({ onSelectEvent, onEventMove })

      const buttons = [...view.container.querySelectorAll<HTMLButtonElement>('.agenda-list-item-btn')]
      buttons[0]!.focus()
      buttons[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
      expect(document.activeElement).toBe(buttons[1])

      buttons[1]!.click()
      expect(onSelectEvent).toHaveBeenCalledWith(expect.objectContaining({ id: 'lec' }))

      const nextBtn = view.container.querySelector<HTMLButtonElement>('[data-event-id="lec"] [data-shift="next"]')!
      nextBtn.click()
      expect(onEventMove).toHaveBeenCalledWith({
        eventId: 'lec',
        start: '2026-09-16T10:00',
        end: '2026-09-16T11:30',
        allDay: false,
      })
    })

    it('shows empty state when no events match and hides shift buttons when readOnly', async () => {
      await setup({ events: [] })
      expect(view.container.querySelector('.agenda-list-empty')!.textContent).toBe('No upcoming events.')

      await view.update({ events: sampleAgendaEvents, readOnly: true, onEventMove: vi.fn() })
      expect(view.container.querySelector('[data-shift]')).toBeNull()
    })

    scheduleMovesContract<Partial<AgendaListOptions>, AgendaListMoveEvent>({
      setup,
      view: () => view,
      onMove: onEventMove => ({ onEventMove }),
      accept: move => ({ events: moveScheduleEvent(sampleAgendaEvents, move.eventId, move) }),
      refresh: () => ({ events: [...sampleAgendaEvents.map(event => ({ ...event })), { id: 'new', title: 'New', start: '2026-09-18T12:00' }] }),
      control: '[data-event-id="lec"] [data-shift="next"]',
      keys: [],
      title: 'Вступна лекція',
      from: 'Tuesday, September 15, 10:00 AM – 11:30 AM',
      to: 'Wednesday, September 16, 10:00 AM – 11:30 AM',
    })
  })
}
