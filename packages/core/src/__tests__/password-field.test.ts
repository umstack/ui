import { describe, expect, it } from 'vitest'
import { createPasswordRules, PasswordFieldState } from '../password-field.js'

describe('PasswordField core logic', () => {
  it('evaluates verifiable rules accurately without unprovable strength claims', () => {
    const rules = createPasswordRules({ minLength: 12, disallowEdgeSpaces: true })
    const state = new PasswordFieldState('pw1', { purpose: 'new-password', rules, required: true })

    expect(state.view.autocomplete).toBe('new-password')
    expect(state.view.inputType).toBe('password')
    expect(state.view.rules.every(r => !r.met)).toBe(true)

    state.input(' short ')
    expect(state.view.rules.map(r => r.met)).toEqual([false, false])
    expect(state.view.customValidity).not.toBe('')

    // Ukrainian characters count properly by code point
    state.input('КвітневийПароль12')
    expect(state.view.rules.map(r => r.met)).toEqual([true, true])
    expect(state.view.customValidity).toBe('')
  })

  it('toggles visibility with status announcements and hides password on reset', () => {
    const state = new PasswordFieldState('pw2', { defaultValue: '' })
    state.toggleReveal()
    expect(state.view.inputType).toBe('text')
    expect(state.view.status).toBe('Password shown.')

    state.reset()
    expect(state.view.inputType).toBe('password')
    expect(state.view.value).toBe('')
  })
})
