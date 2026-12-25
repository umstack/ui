import type { InputSignal, InputSignalWithTransform, ModelSignal } from '@angular/core'
import { describe, expect, it } from 'vitest'
import type { UmButton } from '../src/button.component.js'
import type { UmSelect } from '../src/select.component.js'
import type { UmPagination } from '../src/pagination.component.js'
import type { UmTab } from '../src/tabs.component.js'
import type { UmCalendar } from '../src/calendar.component.js'
import type { UmInput } from '../src/input.component.js'
import type { UmModal } from '../src/modal.component.js'
import type { UmCheckbox } from '../src/checkbox.component.js'

type ExtractInputType<S> =
  S extends ModelSignal<infer M> ? M :
  S extends InputSignal<infer V> ? V :
  S extends InputSignalWithTransform<infer _V, infer W> ? W :
  never

type AngularInputs<T> = {
  [K in keyof T as ExtractInputType<T[K]> extends never ? never : K]?: ExtractInputType<T[K]>
}

function checkInputs<T>(inputs: AngularInputs<T>) {
  return inputs
}

export function verifyAngularPropTypes() {
  const valid = [
    checkInputs<UmButton>({ variant: 'solid', color: 'primary', size: 'md', radius: 'md', disabled: false }),
    checkInputs<UmSelect>({ label: 'City', options: [{ value: 'kyiv', label: 'Kyiv' }] }),
    checkInputs<UmPagination>({ total: 10, defaultPage: 1, showControls: true }),
    checkInputs<UmTab>({ tabId: 'a', selected: true }),
    checkInputs<UmCalendar>({ label: 'Date', min: '2026-01-01', max: '2026-12-31' }),
    checkInputs<UmInput>({ label: 'Name', variant: 'bordered' }),
    checkInputs<UmModal>({ size: 'md', placement: 'center', backdrop: 'opaque' }),
    checkInputs<UmCheckbox>({ checked: false }),
  ]

  const invalid = [
    // @ts-expect-error invalid UmButton variant
    checkInputs<UmButton>({ variant: 'neon' }),
    // @ts-expect-error invalid UmButton color
    checkInputs<UmButton>({ color: 'purple' }),
    // @ts-expect-error invalid UmButton size
    checkInputs<UmButton>({ size: 'xxl' }),
    // @ts-expect-error invalid UmModal backdrop
    checkInputs<UmModal>({ backdrop: 'glass' }),
    // @ts-expect-error total must be number
    checkInputs<UmPagination>({ total: '10' }),
    // @ts-expect-error options must be SelectOption[]
    checkInputs<UmSelect>({ options: 'kyiv' }),
    // @ts-expect-error tabId must be string
    checkInputs<UmTab>({ tabId: 42 }),
    // @ts-expect-error checked must be boolean
    checkInputs<UmCheckbox>({ checked: 'yes' }),
    // @ts-expect-error misspelled color input
    checkInputs<UmButton>({ colr: 'primary' }),
  ]

  return { valid, invalid }
}

describe('angular prop type checks', () => {
  it('compiles valid inputs and rejects invalid inputs under tsc', () => {
    expect(typeof verifyAngularPropTypes).toBe('function')
  })
})
