import { afterEach, expect, it, vi } from 'vitest'
import { DateFieldState } from '../date-field.js'
import { inlineArrowStep, isRtl } from '../direction.js'

afterEach(() => { document.body.replaceChildren(); vi.restoreAllMocks() })

it('reads the nearest direction, including one nested inside the other', () => {
  document.body.innerHTML = '<p id="page"></p><div dir="rtl"><p id="rtl"></p><div dir="ltr"><p id="nested"></p></div></div>'
  const step = (id: string) => {
    const node = document.getElementById(id)!
    return [isRtl(node), inlineArrowStep('ArrowLeft', node), inlineArrowStep('ArrowRight', node)]
  }
  expect(step('page')).toEqual([false, -1, 1])
  expect(step('rtl')).toEqual([true, 1, -1])
  expect(step('nested')).toEqual([false, -1, 1])
})

it('leaves other keys alone without forcing a style calculation', () => {
  const read = vi.spyOn(window, 'getComputedStyle')
  expect(inlineArrowStep('ArrowDown', document.body)).toBeUndefined()
  expect(inlineArrowStep('Home', document.body)).toBeUndefined()
  expect(read).not.toHaveBeenCalled()
})

it('keeps numeric dates left to right except where the locale marks them right to left', () => {
  const direction = (locale: string, granularity?: 'minute') =>
    new DateFieldState({ locale, granularity, defaultValue: '2026-09-15T14:30' }).segmentDirection
  expect(['he-IL', 'fa-IR', 'en-US'].map(locale => direction(locale))).toEqual(['ltr', 'ltr', 'ltr'])
  expect(direction('he-IL', 'minute')).toBe('ltr')
  // Arabic dates run right to left, but a clock inside them would then read 30:02.
  expect(new DateFieldState({ locale: 'ar-EG', defaultValue: '2026-09-15' }).segmentDirection).toBeUndefined()
  expect(direction('ar-EG', 'minute')).toBe('ltr')
})
