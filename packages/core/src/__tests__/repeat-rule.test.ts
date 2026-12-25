import { describe, expect, it } from 'vitest'
import {
  formatRepeatRule,
  nextRepeatOccurrences,
  parseRepeatRule,
  readRepeatRule,
  repeatOccurrences,
  repeatOccurrencesBetween,
  RepeatRuleState,
  serializeRepeatRule,
} from '../repeat-rule.js'

describe('repeat rule dates', () => {
  // The rules and dates of RFC 5545 section 3.8.5.3, with the dates copied from the document.
  it.each([
    ['FREQ=DAILY;INTERVAL=10;COUNT=5', '1997-09-02', '1997-09-02 1997-09-12 1997-09-22 1997-10-02 1997-10-12'],
    ['FREQ=WEEKLY;COUNT=10', '1997-09-02', '1997-09-02 1997-09-09 1997-09-16 1997-09-23 1997-09-30 1997-10-07 1997-10-14 1997-10-21 1997-10-28 1997-11-04'],
    ['FREQ=WEEKLY;INTERVAL=2;COUNT=8;WKST=SU;BYDAY=TU,TH', '1997-09-02', '1997-09-02 1997-09-04 1997-09-16 1997-09-18 1997-09-30 1997-10-02 1997-10-14 1997-10-16'],
    ['FREQ=WEEKLY;INTERVAL=2;UNTIL=19971223;WKST=SU;BYDAY=MO,WE,FR', '1997-09-01', '1997-09-01 1997-09-03 1997-09-05 1997-09-15 1997-09-17 1997-09-19 1997-09-29 1997-10-01 1997-10-03 1997-10-13 1997-10-15 1997-10-17 1997-10-27 1997-10-29 1997-10-31 1997-11-10 1997-11-12 1997-11-14 1997-11-24 1997-11-26 1997-11-28 1997-12-08 1997-12-10 1997-12-12 1997-12-22'],
    ['FREQ=MONTHLY;COUNT=10;BYDAY=1FR', '1997-09-05', '1997-09-05 1997-10-03 1997-11-07 1997-12-05 1998-01-02 1998-02-06 1998-03-06 1998-04-03 1998-05-01 1998-06-05'],
    ['FREQ=WEEKLY;INTERVAL=2;COUNT=4;BYDAY=TU,SU;WKST=MO', '1997-08-05', '1997-08-05 1997-08-10 1997-08-19 1997-08-24'],
    ['FREQ=WEEKLY;INTERVAL=2;COUNT=4;BYDAY=TU,SU;WKST=SU', '1997-08-05', '1997-08-05 1997-08-17 1997-08-19 1997-08-31'],
  ])('matches the RFC 5545 example %s', (rule, start, dates) => {
    expect(nextRepeatOccurrences(rule, start, 100).join(' ')).toBe(dates)
  })

  it('includes the end date and starts on the first date that fits', () => {
    expect(nextRepeatOccurrences('FREQ=WEEKLY;INTERVAL=2;BYDAY=MO;UNTIL=20260202', '2026-01-05', 9))
      .toEqual(['2026-01-05', '2026-01-19', '2026-02-02'])
    expect(nextRepeatOccurrences('FREQ=WEEKLY;INTERVAL=2;BYDAY=MO;UNTIL=20260201', '2026-01-05', 9))
      .toEqual(['2026-01-05', '2026-01-19'])
    // Wednesday 7 January is in the first week, so the second Monday is the 19th. COUNT ignores the start itself.
    expect(nextRepeatOccurrences('FREQ=WEEKLY;INTERVAL=2;BYDAY=MO;COUNT=2', '2026-01-07', 9)).toEqual(['2026-01-19', '2026-02-02'])
    expect(nextRepeatOccurrences('FREQ=DAILY;UNTIL=20260104', '2026-01-05', 9)).toEqual([])
  })

  it('finds last weekdays, skips missing days, and keeps leap days', () => {
    expect(nextRepeatOccurrences('FREQ=MONTHLY;BYDAY=-1FR', '2026-01-31', 4))
      .toEqual(['2026-02-27', '2026-03-27', '2026-04-24', '2026-05-29'])
    expect(nextRepeatOccurrences('FREQ=MONTHLY;BYMONTHDAY=30', '2007-01-30', 3)).toEqual(['2007-01-30', '2007-03-30', '2007-04-30'])
    // 2100 is not a leap year.
    expect(nextRepeatOccurrences('FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=29', '2096-02-29', 2)).toEqual(['2096-02-29', '2104-02-29'])
    expect(nextRepeatOccurrences('FREQ=YEARLY;INTERVAL=2;BYMONTH=1;BYMONTHDAY=10', '2026-06-01', 2)).toEqual(['2028-01-10', '2030-01-10'])
  })

  it('goes on as far as it is read and stops at the end of the calendar', () => {
    expect(nextRepeatOccurrences('FREQ=DAILY', '9999-12-30', 5)).toEqual(['9999-12-30', '9999-12-31'])
    expect(nextRepeatOccurrences('FREQ=WEEKLY;BYDAY=SU', '9999-12-20', 5)).toEqual(['9999-12-26'])
    let count = 0
    const endless = repeatOccurrences('FREQ=WEEKLY;INTERVAL=1;BYDAY=MO', '2026-01-05')
    while (count < 6000 && !endless.next().done) count++
    expect(count).toBe(6000)
    expect(repeatOccurrencesBetween('FREQ=WEEKLY;BYDAY=MO;COUNT=5', '2026-01-05', '2026-01-19', '2026-02-28'))
      .toEqual(['2026-01-19', '2026-01-26', '2026-02-02'])
    expect(repeatOccurrencesBetween('FREQ=DAILY', '2026-01-05', '2026-01-01', '2026-01-06')).toEqual(['2026-01-05', '2026-01-06'])
  })
})

describe('repeat rule text', () => {
  it.each([
    'FREQ=DAILY;INTERVAL=3;COUNT=4',
    'FREQ=WEEKLY;INTERVAL=2;BYDAY=TU,SU;COUNT=4;WKST=SU',
    'FREQ=MONTHLY;BYDAY=-1FR',
    'FREQ=MONTHLY;BYMONTHDAY=-1;UNTIL=20261231T235959Z',
    'FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=29',
  ])('reads and writes %s without a change', rule => {
    expect(serializeRepeatRule(parseRepeatRule(rule)!)).toBe(rule)
  })

  // Each of these is an RFC 5545 example or a common calendar rule. Dropping a part would change its dates.
  it.each([
    'FREQ=YEARLY;UNTIL=20001231;BYMONTH=1;BYDAY=SU,MO,TU,WE,TH,FR,SA',
    'FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU',
    'FREQ=MONTHLY;BYDAY=FR;BYMONTHDAY=13',
    'FREQ=MONTHLY;INTERVAL=2;COUNT=10;BYDAY=1SU,-1SU',
    'FREQ=MONTHLY;COUNT=6;BYDAY=-2MO',
    'FREQ=MONTHLY;BYDAY=5MO',
    'FREQ=MONTHLY;BYDAY=MO',
    'FREQ=MONTHLY;BYMONTHDAY=-3',
    'FREQ=MONTHLY;COUNT=10;BYMONTHDAY=2,15',
    'FREQ=MONTHLY;BYMONTH=1;BYMONTHDAY=5',
    'FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1',
    'FREQ=YEARLY;COUNT=10;BYMONTH=6,7',
    'FREQ=YEARLY;BYMONTHDAY=5',
    'FREQ=YEARLY;BYWEEKNO=20;BYDAY=MO',
    'FREQ=WEEKLY;BYMONTH=6;BYDAY=MO',
    'FREQ=DAILY;BYMONTH=1',
    'FREQ=HOURLY;INTERVAL=3',
    'FREQ=DAILY;INTERVAL=1000',
    'FREQ=DAILY;X-OWNER=1',
  ])('says that %s is a rule it does not describe', rule => {
    expect(readRepeatRule(rule).kind).toBe('unsupported')
    expect(parseRepeatRule(rule)).toBeUndefined()
  })

  it.each(['weekly', 'FREQ=NEVER', 'INTERVAL=2', 'FREQ=DAILY;INTERVAL=0', 'FREQ=DAILY;COUNT=2;UNTIL=20260101', 'FREQ=DAILY;UNTIL=20260230',
    'FREQ=WEEKLY;BYDAY=2MO', 'FREQ=WEEKLY;BYDAY=XX', 'FREQ=WEEKLY;BYMONTHDAY=3', 'FREQ=MONTHLY;BYMONTHDAY=32', 'FREQ=DAILY;FREQ=DAILY'])(
    'says that %s is not a rule', rule => {
      expect(readRepeatRule(rule).kind).toBe('invalid')
    })

  it('does not write an unfinished end as an endless rule', () => {
    expect(serializeRepeatRule({ freq: 'DAILY', interval: 1, endMode: 'until', until: '' })).toBe('')
    expect(serializeRepeatRule({ freq: 'DAILY', interval: 1, endMode: 'count' })).toBe('')
    expect(serializeRepeatRule({ freq: 'DAILY', interval: 0, endMode: 'never' })).toBe('')
  })
})

describe('repeat rule sentence', () => {
  it.each([
    ['FREQ=WEEKLY', 'Щотижня'],
    ['FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE,FR', 'Кожні 2 тижні у понеділок, середу та пʼятницю'],
    ['FREQ=WEEKLY;INTERVAL=5;BYDAY=TU', 'Кожні 5 тижнів у вівторок'],
    ['FREQ=WEEKLY;INTERVAL=11;BYDAY=SA', 'Кожні 11 тижнів у суботу'],
    ['FREQ=WEEKLY;INTERVAL=21;BYDAY=SU', 'Раз на 21 тиждень у неділю'],
    ['FREQ=DAILY;INTERVAL=22;COUNT=1', 'Кожні 22 дні, 1 раз'],
    ['FREQ=DAILY;COUNT=21', 'Щодня, 21 раз'],
    ['FREQ=DAILY;COUNT=12', 'Щодня, 12 разів'],
    ['FREQ=DAILY;COUNT=3', 'Щодня, 3 рази'],
    ['FREQ=MONTHLY;BYDAY=1MO', 'Щомісяця у перший понеділок'],
    ['FREQ=MONTHLY;BYDAY=-1FR', 'Щомісяця в останню пʼятницю'],
    ['FREQ=MONTHLY;INTERVAL=2;BYDAY=3SU', 'Кожні 2 місяці у третю неділю'],
    ['FREQ=MONTHLY;BYMONTHDAY=15', 'Щомісяця 15-го числа'],
    ['FREQ=MONTHLY;BYMONTHDAY=-1', 'Щомісяця в останній день'],
    ['FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=29', 'Щороку 29 лютого'],
    ['FREQ=YEARLY;INTERVAL=4;BYMONTH=2;BYMONTHDAY=-1', 'Кожні 4 роки в останній день лютого'],
    ['FREQ=YEARLY;BYMONTH=8', 'Щороку у серпні'],
    ['FREQ=DAILY;UNTIL=20260630', 'Щодня, до 30 червня 2026 р. включно'],
  ])('says %s in Ukrainian', (rule, sentence) => {
    expect(formatRepeatRule(rule, 'uk-UA').replace(/[\u00a0\u202f]/g, ' ')).toBe(sentence)
  })

  it.each([
    ['FREQ=DAILY', 'Every day'],
    ['FREQ=WEEKLY;INTERVAL=2;BYDAY=FR,MO', 'Every 2 weeks on Monday and Friday'],
    ['FREQ=MONTHLY;BYDAY=-1FR', 'Every month on the last Friday'],
    ['FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=29', 'Every year on February 29'],
    ['FREQ=DAILY;COUNT=1', 'Every day, once'],
    ['FREQ=DAILY;UNTIL=20260630', 'Every day, until Jun 30, 2026'],
  ])('says %s in English, also for a language it does not know', (rule, sentence) => {
    expect(formatRepeatRule(rule, 'en-US')).toBe(sentence)
    expect(formatRepeatRule(rule, 'de-DE')).toBe(sentence)
  })

  it('takes a sentence from the owner', () => {
    const state = new RepeatRuleState('rr', { defaultValue: 'FREQ=WEEKLY;BYDAY=MO', locale: 'de-DE', formatSentence: (spec, locale) => `${locale}: ${spec.freq}` })
    expect(state.view.sentence).toBe('de-DE: WEEKLY')
  })
})

describe('RepeatRuleState', () => {
  const start = { startDate: '2026-01-05', locale: 'en-US' }

  it('has no rule until one is chosen', () => {
    const state = new RepeatRuleState('rr', { ...start, required: true })
    expect(state.value).toBe('')
    expect(state.view).toMatchObject({ frequency: '', editable: false, sentence: '', preview: [], customValidity: 'Enter a repeat rule.' })
    expect(state.setFrequency('WEEKLY')).toBe('FREQ=WEEKLY;BYDAY=MO')
    expect(state.view.customValidity).toBe('')
    expect(state.setFrequency('')).toBe('')
    expect(state.value).toBe('')
  })

  it('returns an untouched rule exactly as it came', () => {
    for (const rule of ['RRULE:FREQ=weekly;COUNT=3', 'FREQ=MONTHLY;UNTIL=20261231T235959Z', 'FREQ=WEEKLY;WKST=SU;INTERVAL=2;BYDAY=SU,TU']) {
      expect(new RepeatRuleState('rr', { ...start, defaultValue: rule }).value).toBe(rule)
    }
    const state = new RepeatRuleState('rr', { ...start, defaultValue: 'FREQ=WEEKLY;WKST=SU;UNTIL=20261231T235959Z;BYDAY=SU' })
    expect(state.input('interval', '2')).toBe('FREQ=WEEKLY;INTERVAL=2;BYDAY=SU;UNTIL=20261231T235959Z;WKST=SU')
  })

  it.each([undefined, { readOnly: true }])('keeps a rule it cannot edit and says so (%o)', locked => {
    const rule = 'FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU'
    const state = new RepeatRuleState('rr', { ...start, ...locked, defaultValue: rule })
    expect(state.value).toBe(rule)
    expect(state.view).toMatchObject({ frequency: 'CUSTOM', editable: false, error: '', customValidity: '', preview: [] })
    expect(state.view.sentence).toContain(rule)
    expect(state.view.frequencies.at(-1)!.value).toBe('CUSTOM')
    expect(state.updateSpec({ freq: 'DAILY' })).toBe(locked ? undefined : 'FREQ=DAILY')
  })

  it('reports text that is not a rule and does not drop it', () => {
    const state = new RepeatRuleState('rr', { ...start, defaultValue: 'FREQ=DAILY;COUNT=5;UNTIL=20261231' })
    expect(state.value).toBe('FREQ=DAILY;COUNT=5;UNTIL=20261231')
    expect(state.view).toMatchObject({ error: 'Enter a valid repeat rule.', customValidity: 'Enter a valid repeat rule.' })
  })

  it('keeps the last rule while an end date, count or interval is being typed', () => {
    const rule = 'FREQ=WEEKLY;BYDAY=MO;UNTIL=20260401'
    const state = new RepeatRuleState('rr', { ...start, defaultValue: rule })
    for (const text of ['', '0002-01-01', '0202-01-01']) {
      expect(state.input('until', text)).toBeUndefined()
      expect(state.value).toBe(rule)
      expect(state.view).toMatchObject({ untilText: text, error: '', customValidity: 'Enter an end date.' })
      expect(state.view.spec.endMode).toBe('until')
    }
    state.showValidation()
    expect(state.view).toMatchObject({ error: 'Enter an end date.', errorField: 'until' })
    expect(state.input('until', '2026-05-01')).toBe('FREQ=WEEKLY;BYDAY=MO;UNTIL=20260501')
    expect(state.view.error).toBe('')
    for (const text of ['', '0', '1.5', '1000']) expect(state.input('interval', text)).toBeUndefined()
    expect(state.view).toMatchObject({ intervalText: '1000', errorField: 'interval' })
  })

  it('keeps typed text when a controlled owner accepts, and drops it for another value', () => {
    const options = { ...start, value: 'FREQ=DAILY;COUNT=3' }
    const state = new RepeatRuleState('rr', options)
    expect(state.input('count', '4')).toBe('FREQ=DAILY;COUNT=4')
    expect(state.value).toBe('FREQ=DAILY;COUNT=3')
    state.input('count', '')
    state.sync({ ...options, value: 'FREQ=DAILY;COUNT=4' })
    expect(state.view.countText).toBe('')
    state.sync({ ...options, value: 'FREQ=DAILY;COUNT=9' })
    expect(state.view.countText).toBe('9')
    state.sync({ ...options, value: '' })
    expect(state.view.frequency).toBe('')
  })

  it('starts a monthly pattern from the start date and remembers choices', () => {
    // 2026-01-29 is the fifth Thursday, which most months do not have.
    const state = new RepeatRuleState('rr', { locale: 'en-US', startDate: '2026-01-29', defaultValue: 'FREQ=WEEKLY;BYDAY=MO,FR' })
    expect(state.setFrequency('MONTHLY')).toBe('FREQ=MONTHLY;BYMONTHDAY=29')
    expect(state.updateSpec({ monthlyMode: 'weekday' })).toBe('FREQ=MONTHLY;BYDAY=-1TH')
    expect(state.setFrequency('WEEKLY')).toBe('FREQ=WEEKLY;BYDAY=MO,FR')
    expect(state.toggleWeekday('MO')).toBe('FREQ=WEEKLY;BYDAY=FR')
    expect(state.toggleWeekday('FR')).toBeUndefined()
    expect(state.view.status).toBe('Select at least one weekday.')
  })

  it('does not show today before it is connected', () => {
    const state = new RepeatRuleState('rr', { locale: 'en-US', defaultValue: 'FREQ=DAILY' })
    expect(state.view).toMatchObject({ preview: [], previewEmpty: '', minUntil: undefined })
    state.connected = true
    expect(state.view.preview).toHaveLength(5)
  })
})
