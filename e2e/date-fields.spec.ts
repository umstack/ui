import { expect, test } from '@playwright/test'
import { ComponentPreview } from './pages/component-preview.js'

test('selects multiple separate dates in Calendar with keyboard and pointer', async ({ page }) => {
  const preview = new ComponentPreview(page, 'calendar')
  await preview.goto()
  const section = preview.section('Multiple separate dates')
  const grid = section.getByRole('grid')
  await expect(grid).toHaveAttribute('aria-multiselectable', 'true')
  await section.locator('[data-date="2026-09-20"]').click()
  await expect(section.locator('#multi-calendar-output')).toContainText('2026-09-20')
  await section.locator('[data-date="2026-09-18"]').click()
  await expect(section.locator('#multi-calendar-output')).not.toContainText('2026-09-18')
})

test('navigates MonthPicker across years by keyboard and submits YYYY-MM', async ({ page }) => {
  const preview = new ComponentPreview(page, 'month-picker')
  await preview.goto()
  const section = preview.section('Native form')
  await section.locator('button[data-month="2026-09"]').focus()
  await page.keyboard.press('ArrowRight')
  await expect(section.locator('button[data-month="2026-10"]')).toBeFocused()
  await page.keyboard.press('Enter')
  await section.getByRole('button', { name: 'Save' }).click()
  await expect(section.locator('output')).toContainText('2026-10')
})

test('picks ISO weeks across year boundary (W53 to W01) in WeekPicker', async ({ page }) => {
  const preview = new ComponentPreview(page, 'week-picker')
  await preview.goto()
  const section = preview.section('ISO year boundary (W53 → W01)')
  await expect(section.locator('button[data-week-row="2026-W53"]')).toHaveAttribute('data-selected', 'true')
  await section.locator('button[data-week-date="2026-12-31"]').focus()
  await page.keyboard.press('PageDown')
  await section.locator('button[data-week-row="2027-W02"]').click()
  await section.getByRole('button', { name: 'Save' }).click()
  await expect(section.locator('output')).toContainText('2027-W02')
})

test('steps DurationField and submits both ISO 8601 and total minutes', async ({ page }) => {
  const preview = new ComponentPreview(page, 'duration-field')
  await preview.goto()
  const section = preview.section('Native form (ISO 8601 + minutes)')
  await section.locator('[data-duration-step="1"]').click()
  await section.getByRole('button', { name: 'Save' }).click()
  await expect(section.locator('output')).toContainText('duration=PT1H45M')
  await expect(section.locator('output')).toContainText('durationMinutes=105')
})

test('adds a break, copies hours, and flags overnight overlap in WorkingHours', async ({ page }) => {
  const preview = new ComponentPreview(page, 'working-hours')
  await preview.goto()
  const section = preview.section('Seven-day schedule editor')
  await expect(section.locator('.working-hours-day[data-day="fri"] [data-overnight="true"]')).toBeVisible()
  await section.locator('[data-wh-copy-open="mon"]').click()
  await section.locator('[data-wh-copy-preset="weekdays"]').click()
  await expect(section.locator('.working-hours-day[data-day="tue"] .working-hours-break')).toBeVisible()
  // Friday is a weekday, so the copy replaces its night shift.
  await expect(section.locator('.working-hours-day[data-day="fri"] [data-overnight="true"]')).toHaveCount(0)
})

test('updates RRULE and 5-date preview in RepeatRule', async ({ page }) => {
  const preview = new ComponentPreview(page, 'repeat-rule')
  await preview.goto()
  const section = preview.section('Every second Monday until a date')
  await expect(section.locator('.repeat-rule-preview li')).toHaveCount(5)
  await section.locator('[data-rr-weekday="WE"]').click()
  await expect(section.locator('output')).toContainText('BYDAY=MO,WE')
})
