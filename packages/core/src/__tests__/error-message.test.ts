import { describe, expect, it } from 'vitest'
import { CheckboxGroupState } from '../checkbox-group.js'
import { checkErrorMessage, formatErrorMessage } from '../error-message.js'

describe('formatErrorMessage', () => {
  it('combines what is wrong with how to fix it cleanly', () => {
    expect(formatErrorMessage('This date is unavailable', 'Choose another date'))
      .toBe('This date is unavailable. Choose another date.')
    expect(formatErrorMessage('File is too large.', 'Choose a file under 5 MB.'))
      .toBe('File is too large. Choose a file under 5 MB.')
    expect(formatErrorMessage('Enter a phone number'))
      .toBe('Enter a phone number.')
    expect(formatErrorMessage('  ', '  '))
      .toBe('')
  })

  it('avoids duplicating the fix when the problem already contains it', () => {
    expect(formatErrorMessage('Choose another date.', 'choose another date'))
      .toBe('Choose another date.')
  })

  it('preserves Ukrainian text and sentence punctuation', () => {
    expect(formatErrorMessage('Ця дата недоступна', 'Оберіть іншу дату'))
      .toBe('Ця дата недоступна. Оберіть іншу дату.')
  })
})

describe('checkErrorMessage', () => {
  it('accepts plain, actionable messages in English and Ukrainian', () => {
    const goodMessages = [
      'Enter an amount such as $1,234.56.',
      'Select at least one option.',
      'This selection is not valid. Choose a different option.',
      'Date must be on or after 2026-01-01.',
      'Draw your signature or type your name.',
      'Введіть номер телефону з кодом країни, наприклад +380.',
    ]
    for (const message of goodMessages) {
      expect(checkErrorMessage(message), message).toEqual({ ok: true, issues: [] })
    }
  })

  it('rejects empty, vague dead-end, jargon-filled, coded, and overly long errors', () => {
    expect(checkErrorMessage('   ').issues.map(i => i.code)).toEqual(['empty'])
    expect(checkErrorMessage('Invalid selection.').issues.map(i => i.code)).toEqual(['no-guidance'])
    expect(checkErrorMessage('Invalid input').issues.map(i => i.code)).toEqual(['no-guidance'])
    expect(checkErrorMessage('Something went wrong.').issues.map(i => i.code)).toEqual(['no-guidance'])
    expect(checkErrorMessage('ERR_INVALID_EMAIL: validation failed').issues.map(i => i.code))
      .toEqual(['error-code', 'jargon', 'no-guidance'])
    expect(checkErrorMessage('Expected integer matching regex ^[0-9]+$').issues.map(i => i.code))
      .toEqual(['jargon', 'no-guidance'])
    expect(checkErrorMessage(`Enter ${'a'.repeat(175)}`).issues.map(i => i.code)).toEqual(['too-long'])
  })

  it('rejects a clear problem without a way to fix it', () => {
    for (const message of [
      'This date is unavailable.',
      'This number is too short.',
      'notes.txt: file type is not allowed.',
      'The start of the course must have a date.',
      'Ця дата недоступна.',
      'Номер закороткий.',
      'Upload failed.',
    ]) expect(checkErrorMessage(message).issues.map(issue => issue.code), message).toEqual(['no-guidance'])
    for (const message of [
      'Complete the date.',
      'Record or upload a voice note.',
      'Set working hours for at least one day.',
      'Поставте оцінку.',
      'This date is unavailable. Choose another date.',
      'notes.txt: this file is too large. Choose a smaller one.',
      'Номер закороткий. Додайте цифри, яких бракує.',
      'Не вдалося зберегти. Перевірте з’єднання та спробуйте ще раз.',
    ]) expect(checkErrorMessage(message), message).toEqual({ ok: true, issues: [] })
  })

  it('uses an actionable fallback error in CheckboxGroupState when validationState is invalid', () => {
    const state = new CheckboxGroupState()
    state.update({ validationState: 'invalid' })
    expect(state.error).toBe('This selection is not valid. Choose a different option.')
    expect(checkErrorMessage(state.error)).toEqual({ ok: true, issues: [] })
  })
})
