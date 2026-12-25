import { afterEach, describe, expect, it, vi } from 'vitest'
import { moveTimetableEntry } from '../src/timetable.js'
import type { TimetableDay, TimetableEntry, TimetableMoveEvent, TimetableOptions, TimetablePeriod } from '../src/timetable.js'
import { scheduleMovesContract } from './schedule-moves-contract.js'

export interface TimetableTestView {
  container: HTMLElement
  update: (props: Partial<TimetableOptions>) => Promise<void>
  flush: () => Promise<void>
  destroy: () => void | Promise<void>
}

export const sampleTimetableDays: TimetableDay[] = [
  { id: 'mon', label: 'Monday' },
  { id: 'tue', label: 'Tuesday' },
  { id: 'wed', label: 'Wednesday' },
]

export const sampleTimetablePeriods: TimetablePeriod[] = [
  { id: 'p1', number: 1, startTime: '08:30', endTime: '10:05' },
  { id: 'p2', number: 2, startTime: '10:20', endTime: '11:55' },
]

export const sampleTimetableEntries: TimetableEntry[] = [
  { id: 'alg', day: 'mon', period: 'p1', title: 'Лінійна алгебра', room: 'Room 204', teacher: 'O. Koval', color: 'primary' },
  { id: 'phys', day: 'mon', period: 'p1', title: 'Фізика', room: 'Room 204', teacher: 'I. Bondar', color: 'warning' },
  { id: 'hist', day: 'tue', period: 'p2', title: 'Історія України', room: 'Room 108', teacher: 'M. Savchenko', color: 'success' },
]

export function timetableContract(
  adapter: string,
  mount: (props: TimetableOptions) => Promise<TimetableTestView>,
) {
  describe(`${adapter} Timetable runtime`, () => {
    let view: TimetableTestView

    afterEach(async () => {
      await view?.destroy()
      document.body.replaceChildren()
    })

    const setup = async (props: Partial<TimetableOptions> = {}) => {
      view = await mount({
        label: 'Group CS-21 timetable',
        days: sampleTimetableDays,
        periods: sampleTimetablePeriods,
        entries: sampleTimetableEntries,
        ...props,
      })
      await view.flush()
    }

    it('renders native table headers, detects room conflicts with text, and filters by room', async () => {
      const onRoomChange = vi.fn()
      await setup({ onRoomChange })

      const table = view.container.querySelector('table.timetable-table')!
      expect(table.getAttribute('aria-label')).toBe('Group CS-21 timetable')
      expect([...table.querySelectorAll('thead th')].map(th => th.textContent)).toEqual(['Lesson', 'Monday', 'Tuesday', 'Wednesday'])

      // Both alg and phys are in Room 204 at mon/p1 -> conflict badge rendered
      expect(view.container.querySelectorAll('.timetable-conflict-badge')).toHaveLength(2)

      const select = view.container.querySelector<HTMLSelectElement>('select.timetable-room-select')!
      select.value = 'Room 108'
      select.dispatchEvent(new Event('change', { bubbles: true }))
      await view.flush()
      expect(onRoomChange).toHaveBeenCalledWith('Room 108')
      expect(view.container.querySelectorAll('.timetable-entry')).toHaveLength(1)
      expect(view.container.querySelector('.timetable-entry-title')!.textContent).toBe('Історія України')
    })

    it('moves lessons via keyboard handle + arrows and via action menu buttons', async () => {
      const onEntryMove = vi.fn()
      const onSelectEntry = vi.fn()
      await setup({ onEntryMove, onSelectEntry })

      view.container.querySelector<HTMLButtonElement>('[data-entry-id="alg"] .timetable-entry-btn')!.click()
      expect(onSelectEntry).toHaveBeenCalledWith(expect.objectContaining({ id: 'alg' }))

      // Keyboard move: lift alg (mon, p1), ArrowRight -> tue, ArrowDown -> p2, Enter -> drop
      const handle = view.container.querySelector<HTMLButtonElement>('[data-timetable-handle="alg"]')!
      handle.click()
      await view.flush()
      const root = view.container.querySelector<HTMLElement>('section.timetable')!
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
      await view.flush()

      expect(onEntryMove).toHaveBeenCalledWith({
        entryId: 'alg',
        fromDay: 'mon',
        fromPeriod: 'p1',
        toDay: 'tue',
        toPeriod: 'p2',
      })

      // Menu alternative: move alg to next period
      view.container.querySelector<HTMLButtonElement>('[data-timetable-menu-trigger="alg"]')!.click()
      await view.flush()
      view.container.querySelector<HTMLButtonElement>('.timetable-menu [data-action="next-period"]')!.click()
      await view.flush()

      expect(onEntryMove).toHaveBeenLastCalledWith({
        entryId: 'alg',
        fromDay: 'mon',
        fromPeriod: 'p1',
        toDay: 'mon',
        toPeriod: 'p2',
      })
    })

    it('hides controls when readOnly and removes announcer on destroy', async () => {
      await setup({ readOnly: true })
      expect(view.container.querySelector('[data-timetable-handle]')).toBeNull()
      expect(view.container.querySelector('[data-timetable-menu-trigger]')).toBeNull()
      await view.destroy()
      expect(document.querySelector('[data-um-announcer]')).toBeNull()
    })

    scheduleMovesContract<Partial<TimetableOptions>, TimetableMoveEvent>({
      setup,
      view: () => view,
      onMove: onEntryMove => ({ onEntryMove }),
      accept: move => ({ entries: moveTimetableEntry(sampleTimetableEntries, move) }),
      refresh: () => ({ entries: [...sampleTimetableEntries.map(entry => ({ ...entry })), { id: 'new', day: 'wed', period: 'p1', title: 'New' }] }),
      remove: () => ({ entries: sampleTimetableEntries.filter(({ id }) => id !== 'alg') }),
      control: '[data-timetable-handle="alg"]',
      keys: ['ArrowRight', 'ArrowDown'],
      title: 'Лінійна алгебра',
      from: 'Monday, lesson 1',
      to: 'Tuesday, lesson 2',
    })

    it('shows the lessons of one kind of week, and only then says which rooms are taken twice', async () => {
      const onWeekChange = vi.fn()
      await setup({
        onWeekChange,
        entries: [
          { id: 'odd', day: 'mon', period: 'p1', title: 'Хімія', room: '1', week: 'odd' },
          { id: 'even', day: 'mon', period: 'p1', title: 'Біологія', room: '1', week: 'even' },
          { id: 'both', day: 'tue', period: 'p1', title: 'Історія', room: '1' },
        ],
      })
      const titles = () => [...view.container.querySelectorAll('.timetable-entry-title')].map(node => node.textContent)
      expect(titles()).toEqual(['Хімія', 'Біологія', 'Історія'])
      expect(view.container.querySelector('.timetable-conflict-badge')).toBeNull()
      const select = view.container.querySelector<HTMLSelectElement>('select.timetable-week-select')!
      select.value = 'even'
      select.dispatchEvent(new Event('change', { bubbles: true }))
      await view.flush()
      expect(onWeekChange).toHaveBeenCalledWith('even')
      expect(titles()).toEqual(['Біологія', 'Історія'])
      // The owner decides when the week is controlled.
      await view.update({ week: 'odd' })
      expect(titles()).toEqual(['Хімія', 'Історія'])
      expect(view.container.querySelector<HTMLSelectElement>('select.timetable-week-select')!.value).toBe('odd')
      await view.update({ hideWeekFilter: true })
      expect(view.container.querySelector('select.timetable-week-select')).toBeNull()
    })

    it('shows a list by day', async () => {
      await setup({ layout: 'list', today: 'tue', headingLevel: 4 })
      expect(view.container.querySelector('table')).toBeNull()
      const headings = [...view.container.querySelectorAll('.timetable-day-heading')]
      expect(headings.map(node => node.textContent)).toEqual(['Monday', 'Tuesday Today', 'Wednesday'])
      expect(headings[0]!.getAttribute('aria-level')).toBe('4')
    })
  })
}
