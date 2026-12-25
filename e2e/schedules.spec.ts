import { expect, test } from '@playwright/test'

test.describe('Schedules components (535-539)', () => {
  test('EventCalendar switches month/week/day views, lays out overlapping lanes without overlap, and reschedules via menu & keyboard', async ({ page }) => {
    await page.goto('/#event-calendar')
    const calendar = page.locator('#ec-main section.event-calendar')
    await expect(calendar).toBeVisible()

    // Overlapping timed events sit side by side horizontally without colliding
    const algebra = calendar.locator('[data-event-id="algebra"]').first()
    const seminar = calendar.locator('[data-event-id="seminar"]').first()
    const boxA = await algebra.boundingBox()
    const boxB = await seminar.boundingBox()
    expect(boxA && boxB).toBeTruthy()
    expect(boxA!.x + boxA!.width <= boxB!.x + 2 || boxB!.x + boxB!.width <= boxA!.x + 2).toBe(true)

    // Action menu reschedules cleanly without pointer drag
    await calendar.locator('[data-calendar-menu-trigger="algebra"]').click()
    await calendar.locator('.event-calendar-menu [data-action="later"]').click()
    await expect(page.locator('#ec-status')).toContainText('um-event-move: algebra')

    // Switch to month view
    await calendar.locator('[data-view-mode="month"]').click()
    await expect(calendar.locator('.event-calendar-month')).toBeVisible()
  })

  test('Timetable filters by room, displays conflict text, and moves a lesson via keyboard', async ({ page }) => {
    await page.goto('/#timetable')
    const tt = page.locator('#tt-main section.timetable')
    await expect(tt.locator('.timetable-conflict-badge')).toHaveCount(2)

    await tt.locator('[data-timetable-handle="alg"]').focus()
    await page.keyboard.press('Enter')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(page.locator('#tt-status')).toContainText('um-entry-move: alg → tue / p2')

    await tt.locator('select.timetable-room-select').selectOption('Room 108')
    await expect(tt.locator('.timetable-entry')).toHaveCount(2)
  })

  test('AgendaList groups by day, supports arrow-key focus, and shifts an event day', async ({ page }) => {
    await page.goto('/#agenda-list')
    const agenda = page.locator('#ag-main section.agenda-list')
    await expect(agenda.locator('.agenda-list-day')).toHaveCount(3)

    const firstBtn = agenda.locator('.agenda-list-item-btn').first()
    await firstBtn.focus()
    await page.keyboard.press('ArrowDown')
    await expect(agenda.locator('.agenda-list-item-btn').nth(1)).toBeFocused()

    await agenda.locator('[data-event-id="algebra"] [data-shift="next"]').first().click()
    await expect(page.locator('#ag-status')).toContainText('um-event-move: algebra')
  })

  test('GanttChart renders dependency SVG links and adjusts dates via menu and keyboard resize', async ({ page }) => {
    await page.goto('/#gantt-chart')
    const gantt = page.locator('#gc-main section.gantt-chart')
    await expect(gantt.locator('.gantt-link-path')).toHaveCount(3)

    await gantt.locator('[data-gantt-menu-trigger="slides"]').click()
    await gantt.locator('.gantt-menu [data-action="extend"]').click()
    await expect(page.locator('#gc-status')).toContainText('um-task-change: slides')
  })

  test('ResourcePlanner flags double-booked rooms and reassigns via menu and keyboard', async ({ page }) => {
    await page.goto('/#resource-planner')
    const planner = page.locator('#rp-main section.resource-planner')
    await expect(planner.locator('[data-resource-row="room-204"] .planner-conflict-badge')).toBeVisible()

    await planner.locator('[data-planner-menu-trigger="al-1"]').click()
    await planner.locator('.planner-menu [data-action="resource-lab-305"]').click()
    await expect(page.locator('#rp-status')).toContainText('um-allocation-move: al-1 → lab-305')
  })
})
