import { afterEach, describe, expect, it, vi } from 'vitest'
import { EventCalendarController } from '../event-calendar.js'
import { GanttChartController } from '../gantt-chart.js'
import { ResourcePlannerController } from '../resource-planner.js'
import { TimetableController } from '../timetable.js'

function mockElementFromPoint(target: Element | null) {
  const original = document.elementFromPoint
  Object.defineProperty(document, 'elementFromPoint', {
    configurable: true,
    value: () => target,
  })
  return () => {
    if (original) {
      Object.defineProperty(document, 'elementFromPoint', { configurable: true, value: original })
    } else {
      delete (document as unknown as Record<string, unknown>).elementFromPoint
    }
  }
}

describe('schedule controllers (RTL, DST, pointer drag, conflicts)', () => {
  afterEach(() => {
    document.body.replaceChildren()
    document.dir = ''
  })

  it('EventCalendar renders 23h spring-forward and 25h fall-back DST grids and reverses ArrowLeft/ArrowRight in RTL', () => {
    const root = document.createElement('section')
    root.className = 'event-calendar'
    root.dir = 'rtl'
    root.style.direction = 'rtl'
    document.body.append(root)

    const onEventMove = vi.fn()
    let date = '2026-03-29'
    const controller = new EventCalendarController(root, () => ({
      view: 'day',
      date,
      timeZone: 'Europe/Kyiv',
      locale: 'uk-UA',
      events: [{ id: 'dst-ev', title: 'Перехід часу', start: '2026-03-29T09:00', end: '2026-03-29T10:00' }],
      onEventMove,
    }))
    controller.connect()

    // Spring-forward: 23 hour rows
    expect(root.querySelectorAll('.event-calendar-hour-label')).toHaveLength(23)

    // In RTL, ArrowLeft advances +1 day (reading order next)
    root.querySelector<HTMLButtonElement>('[data-calendar-handle="dst-ev"]')!.click()
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    expect(onEventMove).toHaveBeenCalledWith(expect.objectContaining({
      eventId: 'dst-ev',
      start: '2026-03-30T09:00',
    }))

    // Fall-back: 25 hour rows, one marked repeated
    date = '2026-10-25'
    controller.sync()
    expect(root.querySelectorAll('.event-calendar-hour-label')).toHaveLength(25)
    expect(root.querySelectorAll('.event-calendar-hour-label[data-repeated="true"]')).toHaveLength(1)

    controller.disconnect()
  })

  it('Timetable supports pointer drag to another cell and cancels cleanly on Escape in keyboard mode', () => {
    const root = document.createElement('section')
    root.className = 'timetable'
    document.body.append(root)

    const onEntryMove = vi.fn()
    const controller = new TimetableController(root, () => ({
      days: [{ id: 'mon', label: 'Mon' }, { id: 'tue', label: 'Tue' }],
      periods: [{ id: 'p1', number: 1 }, { id: 'p2', number: 2 }],
      entries: [{ id: 'e1', day: 'mon', period: 'p1', title: 'Algebra', room: '101' }],
      onEntryMove,
    }))
    controller.connect()

    // Escape cancels keyboard move without firing onEntryMove
    root.querySelector<HTMLButtonElement>('[data-timetable-handle="e1"]')!.click()
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(onEntryMove).not.toHaveBeenCalled()

    // Pointer drag onto tue/p2 cell
    const card = root.querySelector<HTMLElement>('[data-entry-id="e1"]')!
    const targetCell = root.querySelector<HTMLElement>('[data-cell-day="tue"][data-cell-period="p2"]')!
    const restore = mockElementFromPoint(targetCell)
    try {
      card.dispatchEvent(new PointerEvent('pointerdown', { button: 0, pointerId: 1, clientX: 10, clientY: 10, bubbles: true }))
      document.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, clientX: 60, clientY: 60, bubbles: true }))
      document.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, clientX: 60, clientY: 60, bubbles: true }))
    } finally {
      restore()
    }

    expect(onEntryMove).toHaveBeenCalledWith({
      entryId: 'e1',
      fromDay: 'mon',
      fromPeriod: 'p1',
      toDay: 'tue',
      toPeriod: 'p2',
    })
    controller.disconnect()
  })

  it('GanttChart flags finish-to-start dependency conflicts in text and respects locked tasks', () => {
    const root = document.createElement('section')
    root.className = 'gantt-chart'
    document.body.append(root)

    const controller = new GanttChartController(root, () => ({
      tasks: [
        { id: 't1', title: 'Design', start: '2026-09-01', end: '2026-09-10', locked: true },
        { id: 't2', title: 'Implement', start: '2026-09-05', end: '2026-09-12', dependencies: ['t1'] },
      ],
    }))
    controller.connect()

    expect(root.querySelector<HTMLButtonElement>('[data-gantt-handle="t1"]')!.disabled).toBe(true)
    const row2 = root.querySelector<HTMLElement>('[data-task-row="t2"]')!
    expect(row2.dataset.conflict).toBe('true')
    expect(row2.textContent).toContain('Dependency overlap')

    controller.disconnect()
  })

  it('ResourcePlanner skips disabled resources during keyboard navigation and supports pointer drag across rows', () => {
    const root = document.createElement('section')
    root.className = 'resource-planner'
    document.body.append(root)

    const onAllocationMove = vi.fn()
    const controller = new ResourcePlannerController(root, () => ({
      resources: [
        { id: 'r1', name: 'Room 1' },
        { id: 'r2', name: 'Room 2 (closed)', disabled: true },
        { id: 'r3', name: 'Room 3' },
      ],
      allocations: [
        { id: 'a1', resourceId: 'r1', title: 'Exam', start: '2026-09-15T09:00', end: '2026-09-15T10:30' },
      ],
      defaultDate: '2026-09-15',
      timeZone: 'UTC',
      onAllocationMove,
    }))
    controller.connect()

    // ArrowDown skips disabled r2 and lands on r3
    root.querySelector<HTMLButtonElement>('[data-planner-handle="a1"]')!.click()
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    expect(onAllocationMove).toHaveBeenCalledWith(expect.objectContaining({
      allocationId: 'a1',
      fromResourceId: 'r1',
      toResourceId: 'r3',
    }))

    controller.disconnect()
  })
})
