import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { AgendaListController } from '../agenda-list.js'
import { EventCalendarController } from '../event-calendar.js'
import type { EventCalendarOptions } from '../event-calendar.js'
import { GanttChartController } from '../gantt-chart.js'
import type { GanttChartOptions } from '../gantt-chart.js'
import { ResourcePlannerController } from '../resource-planner.js'
import type { ResourcePlannerOptions } from '../resource-planner.js'
import { TimetableController } from '../timetable.js'
import type { TimetableOptions } from '../timetable.js'

interface Controller { connect(): void; disconnect(): void; sync(): void }
type ControllerClass<Options> = new (root: HTMLElement | undefined, readOptions: () => Options) => Controller

const connected: Controller[] = []
/** Mounts a controller. `update` changes the owner's data. */
function mount<Options extends object>(Class: ControllerClass<Options>, initial: Options, dir = '') {
  const root = document.createElement('section')
  if (dir) {
    root.dir = dir
    root.style.direction = dir
  }
  document.body.append(root)
  let options = initial
  const controller = new Class(root, () => options)
  controller.connect()
  connected.push(controller)
  return {
    root,
    find: <Found extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<Found>(selector)!,
    all: (selector: string) => [...root.querySelectorAll<HTMLElement>(selector)],
    update(next: Partial<Options>) {
      options = { ...options, ...next }
      controller.sync()
    },
  }
}

const keys = (...pressed: string[]) => {
  for (const key of pressed) document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: key.replace('Shift+', ''), shiftKey: key.startsWith('Shift+'), bubbles: true, cancelable: true }))
}
const lift = (button: HTMLElement, ...pressed: string[]) => {
  button.focus()
  keys('Enter', ...pressed, 'Enter')
}
const pointer = (type: string, target: EventTarget, x: number, y: number) =>
  target.dispatchEvent(new PointerEvent(type, { button: 0, pointerId: 1, clientX: x, clientY: y, bubbles: true, cancelable: true }))
const drag = (target: Element, from: [number, number], to: [number, number]) => {
  pointer('pointerdown', target, ...from)
  pointer('pointermove', document, ...to)
}
/** Gives elements a place on the screen, which jsdom does not have. */
const layout = (place: (node: HTMLElement) => [x: number, y: number, width: number, height: number] | undefined) => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    return new DOMRect(...place(this) ?? [0, 0, 0, 0])
  })
}
/** jsdom keeps a popover hidden, and so unfocusable, because it has no `showPopover`. */
const mockPopover = () => {
  const toggle = (newState: 'open' | 'closed') => function (this: HTMLElement) {
    this.dispatchEvent(Object.assign(new Event('beforetoggle'), { newState }))
    this.style.display = newState === 'open' ? 'block' : ''
  }
  const names = { showPopover: toggle('open'), hidePopover: toggle('closed') }
  for (const [name, value] of Object.entries(names)) Object.defineProperty(HTMLElement.prototype, name, { configurable: true, value })
  onTestFinished(() => { for (const name in names) Reflect.deleteProperty(HTMLElement.prototype, name) })
}
const announced = () => {
  vi.advanceTimersByTime(250)
  const regions = [...document.querySelectorAll('[data-um-announcer]')]
  const text = regions.map(node => node.textContent).filter(Boolean).join(' | ')
  for (const region of regions) region.textContent = ''
  return text.replace(/\u2009/g, ' ')
}

describe('schedule controllers', () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }) })
  afterEach(() => {
    for (const controller of connected.splice(0)) controller.disconnect()
    vi.useRealTimers()
    vi.restoreAllMocks()
    document.body.replaceChildren()
  })

  describe('EventCalendar', () => {
    const lecture = { id: 'e', title: 'Лекція', start: '2026-09-15T09:00', end: '2026-09-15T10:30' }
    const calendar = (options: EventCalendarOptions, dir?: string) =>
      mount(EventCalendarController, { view: 'week', date: '2026-09-15', today: '2026-09-15', timeZone: 'Europe/Kyiv', locale: 'uk-UA', firstDayOfWeek: 'mon', events: [lecture], ...options }, dir)
    /** Days of 100 px, and hours of 50 px. */
    const grid = (hours = 24) => {
      layout(node => {
        const cell = node.closest('.event-calendar-day-cell') === node ? node : undefined
        const column = node.closest('.event-calendar-day-column') === node ? node : undefined
        if (column) return [[...column.parentElement!.children].indexOf(column) * 100, 0, 100, hours * 50]
        if (cell) return [([...cell.parentElement!.children].indexOf(cell)) * 100, ([...cell.parentElement!.parentElement!.children].indexOf(cell.parentElement!) - 1) * 100, 100, 100]
        return undefined
      })
    }

    it('shows the day the clocks change with its real hours, and names the repeated one', () => {
      const view = calendar({ view: 'day', date: '2026-03-29', events: [] })
      const hours = () => view.all('.event-calendar-hour-label').map(node => node.textContent)
      expect(hours()).toHaveLength(23)
      expect(hours()).not.toContain('03:00')
      view.update({ date: '2026-10-25', labels: { repeatedHour: time => `${time} (вдруге)` } })
      expect(hours()).toHaveLength(25)
      expect(hours().slice(2, 6)).toEqual(['02:00', '03:00', '03:00 (вдруге)', '04:00'])
    })

    it.each([
      ['spring', '2026-03-25', '2026-03-29', 24, 10],
      ['autumn', '2026-10-21', '2026-10-25', 25, 11],
    ])('keeps 10:00 in one line on every day of the %s week', (_, date, sunday, rows, row) => {
      const view = calendar({ date, events: [
        { id: 'fri', title: 'П’ятниця', start: `${sunday.slice(0, 8)}${Number(sunday.slice(8)) - 2}T10:00` },
        { id: 'sun', title: 'Неділя', start: `${sunday}T10:00` },
      ] })
      expect(view.all('.event-calendar-hour-label')).toHaveLength(rows)
      const top = `${Number((row / rows * 100).toFixed(4))}%`
      for (const id of ['fri', 'sun']) expect(view.find(`[data-event-id="${id}"]`).style.insetBlockStart).toBe(top)
      expect(view.all('[data-skipped]')).toHaveLength(rows === 24 ? 1 : 6)
    })

    it('goes to the next day with the left arrow when the page reads from right to left', () => {
      const onEventMove = vi.fn()
      const view = calendar({ onEventMove }, 'rtl')
      lift(view.find('[data-calendar-handle="e"]'), 'ArrowLeft')
      expect(onEventMove).toHaveBeenCalledWith(expect.objectContaining({ start: '2026-09-16T09:00', end: '2026-09-16T10:30' }))
    })

    it('drops where the pointer lets go: another day and a half hour, also above another event', () => {
      const onEventMove = vi.fn()
      const onSelectEvent = vi.fn()
      const view = calendar({ onEventMove, onSelectEvent, events: [lecture, { id: 'busy', title: 'Інше', start: '2026-09-17T08:00', end: '2026-09-17T20:00' }] })
      grid()
      const card = view.find('[data-event-id="e"] .event-calendar-event-btn')
      drag(card, [150, 460], [350, 535])
      expect(view.find('.event-calendar-preview').textContent).toBe('10:30–12:00')
      expect(view.root.dataset.dragging).toBe('true')
      pointer('pointerup', document, 350, 535)
      expect(onEventMove).toHaveBeenCalledOnce()
      expect(onEventMove).toHaveBeenCalledWith({ eventId: 'e', start: '2026-09-17T10:30', end: '2026-09-17T12:00', allDay: false })
      // The browser sends a click to the element under the pointer.
      view.find('[data-event-id="e"] .event-calendar-event-btn').click()
      expect(onSelectEvent).not.toHaveBeenCalled()
      vi.advanceTimersByTime(0)
      view.find('[data-event-id="e"] .event-calendar-event-btn').click()
      expect(onSelectEvent).toHaveBeenCalledOnce()
    })

    it('keeps the clock time when the pointer goes over a clock change', () => {
      const onEventMove = vi.fn()
      const view = calendar({ date: '2026-10-21', onEventMove, events: [{ id: 'e', title: 'Лекція', start: '2026-10-23T10:00', end: '2026-10-23T11:00' }] })
      grid(25)
      drag(view.find('[data-event-id="e"]').querySelector('button')!, [450, 560], [650, 560])
      pointer('pointerup', document, 650, 560)
      expect(onEventMove).toHaveBeenCalledWith(expect.objectContaining({ start: '2026-10-25T10:00', end: '2026-10-25T11:00' }))
    })

    it('drops at the hour under the pointer on the day that has no 03:00', () => {
      const onEventMove = vi.fn()
      const view = calendar({ view: 'day', date: '2026-03-29', onEventMove, events: [{ id: 'e', title: 'Нічна зміна', start: '2026-03-29T01:00', end: '2026-03-29T02:00' }] })
      grid(23)
      // The lines are 00:00, 01:00, 02:00, 04:00 and 05:00.
      drag(view.find('[data-event-id="e"] .event-calendar-event-btn'), [50, 60], [50, 210])
      pointer('pointerup', document, 50, 210)
      expect(onEventMove).toHaveBeenCalledWith(expect.objectContaining({ start: '2026-03-29T05:00', end: '2026-03-29T06:00' }))
    })

    it('drops on a day of the month and keeps the time', () => {
      const onEventMove = vi.fn()
      const view = calendar({ view: 'month', onEventMove })
      grid()
      drag(view.find('[data-event-id="e"] .event-calendar-event-btn'), [150, 250], [650, 350])
      expect(view.find('[data-drop-over]').dataset.dropDay).toBe('2026-09-27')
      pointer('pointerup', document, 650, 350)
      expect(onEventMove).toHaveBeenCalledWith(expect.objectContaining({ start: '2026-09-27T09:00', end: '2026-09-27T10:30' }))
    })

    it('forgets a pointer drag on Escape, on a cancelled pointer, and outside the calendar', () => {
      const onEventMove = vi.fn()
      const view = calendar({ onEventMove })
      grid()
      const card = () => view.find('[data-event-id="e"] .event-calendar-event-btn')
      drag(card(), [150, 460], [350, 460])
      keys('Escape')
      pointer('pointerup', document, 350, 460)
      drag(card(), [150, 460], [350, 460])
      pointer('pointercancel', document, 350, 460)
      drag(card(), [150, 460], [350, 460])
      pointer('pointermove', document, 5000, 5000)
      pointer('pointerup', document, 5000, 5000)
      expect(onEventMove).not.toHaveBeenCalled()
      expect(view.root.dataset.dragging).toBeUndefined()
    })

    it('goes on with a pointer drag when new data comes, and counts from it', () => {
      const onEventMove = vi.fn()
      const view = calendar({ onEventMove })
      grid()
      drag(view.find('[data-event-id="e"] .event-calendar-event-btn'), [150, 460], [250, 460])
      view.update({ events: [{ ...lecture, title: 'Нова назва' }, { ...lecture, id: 'other' }] })
      expect(view.find('[data-event-id="e"]').dataset.lifted).toBe('true')
      pointer('pointermove', document, 350, 460)
      pointer('pointerup', document, 350, 460)
      expect(onEventMove).toHaveBeenCalledWith(expect.objectContaining({ eventId: 'e', start: '2026-09-17T09:00' }))
    })

    it('leaves touch scrolling to the browser, except on the move button', () => {
      const view = calendar({})
      grid()
      const press = (target: Element) => target.dispatchEvent(new PointerEvent('pointerdown', { button: 0, pointerId: 1, pointerType: 'touch', clientX: 150, clientY: 460, bubbles: true }))
      press(view.find('.event-calendar-event-btn'))
      pointer('pointermove', document, 350, 460)
      expect(view.root.dataset.dragging).toBeUndefined()
      press(view.find('[data-calendar-handle="e"]'))
      pointer('pointermove', document, 350, 460)
      expect(view.root.dataset.dragging).toBe('true')
    })

    it('shows an event over midnight on both days, with one place for its menu', () => {
      const view = calendar({ events: [{ id: 'n', title: 'Чергування', start: '2026-09-15T22:00', end: '2026-09-16T06:00' }], labels: { continuesAfter: 'Далі завтра', continuesBefore: 'З учора' } })
      const names = view.all('.event-calendar-event-btn').map(node => node.getAttribute('aria-label'))
      expect(names).toEqual([
        'Чергування, вівторок, 15 вересня, 22:00–00:00, Далі завтра',
        'Чергування, середа, 16 вересня, 00:00–06:00, З учора',
      ])
      view.all('[data-calendar-menu-trigger="n"]')[1]!.click()
      expect(view.all('[role="menu"]')).toHaveLength(1)
      expect(view.all('[aria-expanded="true"]')).toHaveLength(2)
      expect(view.all('[role="menuitem"]').length).toBeGreaterThan(0)
    })

    it('says "today" in text, and shows week numbers when asked', () => {
      const view = calendar({ view: 'month', date: '2027-01-01', today: '2027-01-01', showWeekNumbers: true, labels: { today: 'Сьогодні', weekNumber: week => `Тиждень ${week}` } })
      expect(view.all('.event-calendar-week-number').map(node => node.textContent)).toEqual(['53', '1', '2', '3', '4'])
      expect(view.find('.event-calendar-week-number').getAttribute('aria-label')).toBe('Тиждень 53')
      expect(view.find('[aria-current="date"]').textContent).toContain('Сьогодні')
      expect(view.find('[aria-current="date"]').getAttribute('aria-label')).toContain('Сьогодні')
      view.update({ view: 'week' })
      expect(view.find('.event-calendar-title').textContent).toContain('Тиждень 53')
      expect(view.find('[aria-current="date"]').textContent).toContain('Сьогодні')
    })

    it('shows earlier and later hours only when an event needs them', () => {
      const view = calendar({ startHour: 8, endHour: 18 })
      expect(view.all('.event-calendar-hour-label')).toHaveLength(10)
      view.update({ events: [lecture, { id: 'late', title: 'Вечір', start: '2026-09-16T20:15', end: '2026-09-16T21:00' }] })
      expect(view.all('.event-calendar-hour-label').map(node => node.textContent)).toContain('20:00')
      expect(view.all('.event-calendar-hour-label')).toHaveLength(13)
    })

    it('opens and closes the menu of an event from the same button', () => {
      mockPopover()
      const view = calendar({})
      const button = view.find('[data-calendar-menu-trigger="e"]')
      button.click()
      expect(document.activeElement).toBe(view.find('[role="menuitem"]'))
      keys('Escape')
      expect(view.all('[role="menuitem"]')).toHaveLength(0)
      expect(document.activeElement).toBe(button)
      // A press outside a popover closes it before the click arrives, so the click must not open it again.
      button.click()
      pointer('pointerdown', button, 0, 0)
      view.find('[role="menu"]').hidePopover()
      view.find('[data-calendar-menu-trigger="e"]').click()
      expect(view.all('[role="menuitem"]')).toHaveLength(0)
    })
  })

  describe('Timetable', () => {
    const timetable = (options: Partial<TimetableOptions>) => mount(TimetableController, {
      days: [{ id: 'mon', label: 'Понеділок' }, { id: 'tue', label: 'Вівторок' }],
      periods: [{ id: 'p1', number: 1, startTime: '08:30' }, { id: 'p2', number: 2 }, { id: 'p3', number: 3, endTime: '13:25' }],
      entries: [{ id: 'e1', day: 'mon', period: 'p1', title: 'Алгебра', room: '101' }],
      ...options,
    })

    it('drops on another cell, and keeps a lesson of two periods inside the day', () => {
      const onEntryMove = vi.fn()
      const view = timetable({ onEntryMove, entries: [{ id: 'e1', day: 'mon', period: 'p1', title: 'Алгебра', span: 2 }] })
      layout(({ dataset: { cellDay, cellPeriod } }) => cellDay ? [cellDay === 'mon' ? 0 : 100, (Number(cellPeriod!.slice(1)) - 1) * 100, 100, 100] : undefined)
      drag(view.find('.timetable-entry-btn'), [10, 10], [150, 250])
      expect(view.find('[data-drop-over]').dataset).toMatchObject({ cellDay: 'tue', cellPeriod: 'p2' })
      pointer('pointerup', document, 150, 250)
      expect(onEntryMove).toHaveBeenCalledWith({ entryId: 'e1', fromDay: 'mon', fromPeriod: 'p1', toDay: 'tue', toPeriod: 'p2' })
    })

    it('shows a long lesson in every period it takes and never moves its end past the day', () => {
      const onEntryMove = vi.fn()
      const view = timetable({ onEntryMove, entries: [{ id: 'e1', day: 'mon', period: 'p2', title: 'Практикум', span: 2, room: '1' }, { id: 'e2', day: 'mon', period: 'p3', title: 'Хімія', room: '1' }] })
      expect(view.find('[data-cell-day="mon"][data-cell-period="p3"]').textContent).toContain('Практикум (continued)')
      expect(view.all('[data-conflict]')).toHaveLength(2)
      lift(view.find('[data-timetable-handle="e1"]'), 'ArrowDown')
      expect(onEntryMove).not.toHaveBeenCalled()
      view.find('[data-timetable-menu-trigger="e1"]').click()
      expect(view.all('[role="menuitem"]').map(node => node.dataset.action)).toEqual(['prev-period', 'next-day'])
    })

    it.each([1e6, Infinity, NaN, -2])('draws a lesson with a span of %s', span => {
      const set = vi.spyOn(Map.prototype, 'set')
      const view = timetable({ entries: [{ id: 'e1', day: 'mon', period: 'p2', title: 'Практикум', room: '1', span }] })
      expect(set.mock.calls.length).toBeLessThan(1000)
      set.mockRestore()
      expect(view.all('.timetable-continued')).toHaveLength(span > 1 ? 1 : 0)
    })

    it('lets groups share a lesson and lets weeks share a room', () => {
      const lesson = { day: 'mon', period: 'p1', room: '101' }
      const view = timetable({ entries: [
        { ...lesson, id: 'a', title: 'Алгебра', teacher: 'Коваль', group: 'КН-1', week: 'odd' },
        { ...lesson, id: 'b', title: 'Алгебра', teacher: 'Коваль', group: 'КН-2', week: 'odd' },
        { ...lesson, id: 'c', title: 'Фізика', teacher: 'Шевчук', group: ['КН-1', 'КН-2'], week: 'even' },
      ] })
      expect(view.all('[data-conflict]')).toHaveLength(0)
      expect(view.find('[data-entry-id="c"]').textContent).toContain('КН-1, КН-2')
      view.update({ entries: [
        { ...lesson, id: 'a', title: 'Алгебра', teacher: 'Коваль', week: 'odd' },
        { ...lesson, id: 'c', title: 'Фізика', teacher: 'Шевчук' },
      ] })
      expect(view.all('[data-conflict]')).toHaveLength(2)
    })

    it('becomes a list by day when it is narrow', () => {
      layout(node => node.tagName === 'SECTION' ? [0, 0, 360, 800] : undefined)
      const view = timetable({ today: 'tue', labels: { today: 'Сьогодні', emptyDay: 'Пар немає.' } })
      expect(view.root.dataset.layout).toBe('list')
      expect(view.find('table')).toBeNull()
      expect(view.all('.timetable-day').map(node => node.textContent)).toEqual([expect.stringContaining('Алгебра'), 'Вівторок СьогодніПар немає.'])
      view.update({ layout: 'table' })
      expect(view.find('table')).not.toBeNull()
    })
  })

  describe('AgendaList', () => {
    it('keeps an all-day event on its day in every time zone', () => {
      const view = mount(AgendaListController, {
        timeZone: 'America/Los_Angeles', locale: 'uk-UA', today: '2026-09-15',
        events: [{ id: 'a', title: 'Свято', start: '2026-09-15T00:00:00Z', end: '2026-09-15T00:00:00Z', allDay: true }],
      })
      expect(view.all('[data-date]').map(node => node.dataset.date)).toEqual(['2026-09-15'])
    })
  })

  describe('GanttChart', () => {
    const gantt = (options: Partial<GanttChartOptions>, dir?: string) => mount(GanttChartController, {
      locale: 'en-US', today: '2026-09-03',
      tasks: [
        { id: 'a', title: 'Design', start: '2026-09-01', end: '2026-09-10' },
        { id: 'b', title: 'Build', start: '2026-09-11', end: '2026-09-12', dependencies: ['a'] },
      ],
      ...options,
    }, dir)
    const notes = (view: ReturnType<typeof gantt>, id: string) => view.find(`[data-task-row="${id}"] .gantt-task-meta`).textContent!

    it.each([
      ['finish-to-start', '2026-09-10', '2026-09-10', '2026-09-11'],
      ['start-to-start', '2026-08-31', '2026-08-31', '2026-09-01'],
    ] as const)('says when a task starts too early for a %s link', (type, early, _, right) => {
      const links = [{ from: 'a', to: 'b', type }]
      const tasks = (start: string) => [{ id: 'a', title: 'Design', start: '2026-09-01', end: '2026-09-10' }, { id: 'b', title: 'Build', start, end: '2026-09-20' }]
      const view = gantt({ links, tasks: tasks(early) })
      expect(notes(view, 'b')).toContain('Dependency overlap')
      view.update({ tasks: tasks(right) })
      expect(notes(view, 'b')).not.toContain('Dependency overlap')
    })

    it('names circular links and links to tasks that do not exist', () => {
      const view = gantt({ tasks: [
        { id: 'a', title: 'Design', start: '2026-09-01', dependencies: ['c'] },
        { id: 'b', title: 'Build', start: '2026-09-02', dependencies: ['a', 'gone'] },
        { id: 'c', title: 'Ship', start: '2026-09-03', dependencies: ['b'] },
        { id: 'd', title: 'Party', start: '2026-09-04', dependencies: ['c'] },
      ], labels: { dependencyCycle: 'CYCLE', dependencyMissing: ids => `MISSING ${ids}` } })
      for (const id of ['a', 'b', 'c']) expect(notes(view, id)).toContain('CYCLE')
      expect(notes(view, 'd')).not.toContain('CYCLE')
      expect(notes(view, 'b')).toContain('MISSING gone')
      expect(view.find('[data-task-row="b"] .gantt-task-title').getAttribute('aria-label')).toContain('MISSING gone')
    })

    it('leaves a task without an end open when it moves, and gives it one when it is resized', () => {
      const onTaskChange = vi.fn()
      const view = gantt({ onTaskChange, tasks: [{ id: 'a', title: 'Design', start: '2026-09-01' }] })
      expect(notes(view, 'a')).not.toContain('–')
      lift(view.find('[data-gantt-handle="a"]'), 'ArrowRight')
      expect(onTaskChange).toHaveBeenLastCalledWith({ taskId: 'a', start: '2026-09-02' })
      lift(view.find('[data-gantt-handle="a"]'), 'Shift+ArrowRight')
      expect(onTaskChange).toHaveBeenLastCalledWith({ taskId: 'a', start: '2026-09-01', end: '2026-09-02' })
    })

    it('draws all of a very long plan with a limited number of dates', () => {
      const view = gantt({ tasks: [{ id: 'a', title: 'Forest', start: '1990-02-28', end: '2090-02-28' }, { id: 'b', title: 'Last', start: '2090-02-27', end: '2090-02-28' }] })
      expect(view.find('.gantt-grid').dataset.ticks).toBe('year')
      expect(view.all('.gantt-tick').length).toBeLessThanOrEqual(400)
      expect(view.all('.gantt-tick').at(-1)!.textContent).toBe('2090')
      const { insetInlineStart, inlineSize } = view.find('[data-task-id="b"]').style
      expect(parseFloat(insetInlineStart) + parseFloat(inlineSize)).toBeLessThan(100)
      expect(parseFloat(insetInlineStart)).toBeGreaterThan(99)
    })

    it.each([['', 1], ['rtl', -1]] as const)('drags a bar and its end by days, direction "%s"', (dir, sign) => {
      const onTaskChange = vi.fn()
      const view = gantt({ onTaskChange }, dir)
      // From August 31 to September 14.
      layout(node => node.matches('.gantt-track') ? [0, 0, 150, 40] : undefined)
      drag(view.find('[data-task-id="a"]'), [50, 10], [50 + sign * 24, 10])
      expect(notes(view, 'a')).toContain('Sep 3')
      pointer('pointerup', document, 50 + sign * 24, 10)
      expect(onTaskChange).toHaveBeenLastCalledWith({ taskId: 'a', start: '2026-09-03', end: '2026-09-12' })
      vi.advanceTimersByTime(0)
      drag(view.find('[data-gantt-resize="a"]'), [100, 10], [100 - sign * 500, 10])
      pointer('pointerup', document, 100 - sign * 500, 10)
      expect(onTaskChange).toHaveBeenLastCalledWith({ taskId: 'a', start: '2026-09-01', end: '2026-09-01' })
      vi.advanceTimersByTime(0)
      // The name does not follow the pointer.
      drag(view.find('[data-task-row="a"] .gantt-task-title'), [50, 10], [90, 10])
      expect(view.root.dataset.dragging).toBeUndefined()
      pointer('pointerup', document, 90, 10)
    })

    it('does not move a locked task', () => {
      const onTaskChange = vi.fn()
      const view = gantt({ onTaskChange, tasks: [{ id: 'a', title: 'Design', start: '2026-09-01', locked: true }] })
      expect(view.find<HTMLButtonElement>('[data-gantt-handle="a"]').disabled).toBe(true)
      layout(node => node.matches('.gantt-track') ? [0, 0, 150, 40] : undefined)
      drag(view.find('[data-task-id="a"]'), [50, 10], [90, 10])
      pointer('pointerup', document, 90, 10)
      expect(onTaskChange).not.toHaveBeenCalled()
    })
  })

  describe('ResourcePlanner', () => {
    const rooms = [{ id: 'r1', name: 'Ауд. 1' }, { id: 'r2', name: 'Ауд. 2', disabled: true }, { id: 'r3', name: 'Ауд. 3' }]
    const exam = { id: 'a1', resourceId: 'r1', title: 'Іспит', start: '2026-09-15T09:00', end: '2026-09-15T10:30' }
    const planner = (options: Partial<ResourcePlannerOptions>) => mount(ResourcePlannerController, {
      resources: rooms, allocations: [exam], date: '2026-09-15', today: '2026-09-15', timeZone: 'Europe/Kyiv', locale: 'uk-UA', firstDayOfWeek: 'mon', ...options,
    })
    /** Rows of 100 px under a head of 100 px. Hours or days are 100 px wide. */
    const grid = (columns: number) => {
      layout(node => {
        if (node.matches('.planner-slots-head')) return [0, 0, columns * 100, 100]
        const { resourceRow } = node.dataset
        return resourceRow ? [0, [...node.parentElement!.children].indexOf(node) * 100 + 100, columns * 100, 100] : undefined
      })
    }
    const card = (view: ReturnType<typeof planner>) => view.find('[data-allocation-id="a1"] .planner-allocation-btn')

    it('steps over a closed room with the keyboard', () => {
      const onAllocationMove = vi.fn()
      const view = planner({ onAllocationMove })
      lift(view.find('[data-planner-handle="a1"]'), 'ArrowDown')
      expect(onAllocationMove).toHaveBeenCalledWith(expect.objectContaining({ allocationId: 'a1', fromResourceId: 'r1', toResourceId: 'r3' }))
      expect(view.find('[data-resource-row="r2"]').textContent).toContain('Unavailable')
    })

    it('drops in another room at another time, but not in a closed one', () => {
      const onAllocationMove = vi.fn()
      const view = planner({ onAllocationMove })
      grid(10)
      drag(card(view), [150, 150], [150, 250])
      pointer('pointerup', document, 150, 250)
      expect(onAllocationMove).not.toHaveBeenCalled()
      vi.advanceTimersByTime(0)
      drag(card(view), [150, 150], [295, 350])
      expect(view.find('.planner-preview')).not.toBeNull()
      pointer('pointerup', document, 295, 350)
      expect(onAllocationMove).toHaveBeenCalledWith({ allocationId: 'a1', fromResourceId: 'r1', toResourceId: 'r3', start: '2026-09-15T10:30', end: '2026-09-15T12:00' })
    })

    it('keeps the room under the pointer when a new room is added above it', () => {
      const onAllocationMove = vi.fn()
      const view = planner({ onAllocationMove })
      grid(10)
      drag(card(view), [150, 150], [150, 350])
      view.update({ resources: [{ id: 'r0', name: 'Нова' }, ...rooms] })
      pointer('pointerup', document, 150, 350)
      expect(onAllocationMove).toHaveBeenCalledWith(expect.objectContaining({ toResourceId: 'r3' }))
    })

    it('moves by whole days in the week view', () => {
      const onAllocationMove = vi.fn()
      const view = planner({ view: 'week', onAllocationMove })
      grid(7)
      expect(view.all('.planner-slot-head')).toHaveLength(7)
      expect(view.find('[data-allocation-id="a1"]').style.insetInlineStart).toBe(`${Number((100 / 7).toFixed(4))}%`)
      drag(card(view), [190, 150], [310, 150])
      pointer('pointerup', document, 310, 150)
      expect(onAllocationMove).toHaveBeenCalledWith(expect.objectContaining({ toResourceId: 'r1', start: '2026-09-17T09:00', end: '2026-09-17T10:30' }))
    })

    it('shows bookings outside the usual hours', () => {
      const view = planner({ allocations: [{ ...exam, start: '2026-09-15T06:00', end: '2026-09-15T07:00' }, { ...exam, id: 'a2', start: '2026-09-15T22:00', end: '2026-09-16T00:00' }] })
      expect(view.all('.planner-allocation')).toHaveLength(2)
      const hours = view.all('.planner-slot-head').map(node => node.textContent)
      expect([hours[0], hours.at(-1)]).toEqual(['06:00', '23:00'])
    })

    it('says which bookings need one room at the same time, and not only the room', () => {
      const view = planner({ allocations: [exam, { ...exam, id: 'a2', title: 'Залік', start: '2026-09-15T10:00' }, { ...exam, id: 'a3', title: 'Після', start: '2026-09-15T10:30', end: '2026-09-15T11:00' }] })
      expect(view.all('.planner-allocation[data-conflict]').map(node => node.dataset.allocationId)).toEqual(['a1', 'a2'])
      expect(card(view).getAttribute('aria-label')).toBe('Іспит, Ауд. 1, вівторок, 15 вересня, 09:00 – 10:30, Double-booked')
    })
  })

  it('waits for the promised answer, even when the new data comes first', async () => {
    let answer!: () => void
    const event = { id: 'e', title: 'Лекція', start: '2026-09-15T09:00', end: '2026-09-15T10:00' }
    const view = mount(EventCalendarController, {
      view: 'week', date: '2026-09-15', timeZone: 'UTC', locale: 'uk-UA', events: [event],
      onEventMove: () => new Promise<void>(resolve => { answer = resolve }),
    } as EventCalendarOptions)
    lift(view.find('[data-calendar-handle="e"]'), 'ArrowDown')
    announced()
    view.update({ events: [{ ...event, start: '2026-09-15T09:30', end: '2026-09-15T10:30' }] })
    expect(announced()).toBe('')
    expect(view.find('[data-pending]')).not.toBeNull()
    answer()
    for (let turn = 0; turn < 4; turn++) await Promise.resolve()
    expect(announced()).toBe('Лекція moved to вівторок, 15 вересня, 09:30 – 10:30.')
    expect(view.find('[data-pending]')).toBeNull()
  })

  it('ends the move of an item that its owner locks meanwhile, and says so', () => {
    const onEventMove = vi.fn()
    const event = { id: 'e', title: 'Лекція', start: '2026-09-15T09:00' }
    const view = mount(EventCalendarController, { view: 'week', date: '2026-09-15', timeZone: 'UTC', events: [event], onEventMove } as EventCalendarOptions)
    view.find('[data-calendar-handle="e"]').focus()
    keys('Enter', 'ArrowDown')
    announced()
    view.update({ events: [{ ...event, locked: true }] })
    expect(announced()).toBe('Move cancelled for Лекція.')
    expect(view.find('[data-lifted]')).toBeNull()
    keys('Enter')
    expect(onEventMove).not.toHaveBeenCalled()
  })

  it('tells the reader about every step and the result', () => {
    const view = mount(EventCalendarController, {
      view: 'week', date: '2026-09-15', timeZone: 'Europe/Kyiv', locale: 'uk-UA',
      events: [{ id: 'e', title: 'Лекція', start: '2026-09-15T09:00', end: '2026-09-15T10:00' }],
      labels: { lifted: (title, place) => `Взято ${title}: ${place}`, returned: (title, place) => `${title} повернуто: ${place}` },
    } as EventCalendarOptions)
    view.find('[data-calendar-handle="e"]').focus()
    keys('Enter')
    expect(announced()).toBe('Взято Лекція: вівторок, 15 вересня, 09:00 – 10:00')
    keys('ArrowDown')
    expect(announced()).toBe('вівторок, 15 вересня, 09:30 – 10:30')
    keys('Enter')
    expect(announced()).toBe('Лекція повернуто: вівторок, 15 вересня, 09:00 – 10:00')
  })
})
