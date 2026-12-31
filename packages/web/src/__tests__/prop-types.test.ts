import { describe, expect, it } from 'vitest'
import type {
  ButtonVariant,
  InputVariant,
  ModalBackdrop,
  SemanticColor,
  SelectOption,
  Size,
  UmCalendar,
  UmColorPicker,
  UmMoneyField,
  UmPhoneField,
  UmTransferList,
} from '../index.js'

export function verifyWebPropTypes(
  calendar: UmCalendar,
  colorPicker: UmColorPicker,
  moneyField: UmMoneyField,
  phoneField: UmPhoneField,
  transferList: UmTransferList,
) {
  // Valid assignments and core attribute union types
  const validVariant: ButtonVariant = 'solid'
  const validInputVariant: InputVariant = 'bordered'
  const validColor: SemanticColor = 'primary'
  const validSize: Size = 'md'
  const validBackdrop: ModalBackdrop = 'opaque'
  const validOptions: SelectOption[] = [{ value: 'kyiv', label: 'Kyiv' }]
  calendar.value = '2026-06-15'
  colorPicker.swatches = [{ value: '#2563eb', label: 'Blue' }]
  moneyField.value = '12.50'
  phoneField.value = '+380501234567'
  transferList.items = [{ value: 'a', label: 'Alpha' }]

  // Invalid assignments rejected at compile time
  // @ts-expect-error invalid ButtonVariant
  const badVariant: ButtonVariant = 'neon'
  // @ts-expect-error invalid InputVariant
  const badInputVariant: InputVariant = 'glass'
  // @ts-expect-error invalid SemanticColor
  const badColor: SemanticColor = 'purple'
  // @ts-expect-error invalid Size
  const badSize: Size = 'xxl'
  // @ts-expect-error invalid ModalBackdrop
  const badBackdrop: ModalBackdrop = 'smoke'
  // @ts-expect-error SelectOption requires label string
  const badOptions: SelectOption[] = [{ value: 'kyiv' }]
  // @ts-expect-error UmCalendar.value must be string
  calendar.value = 123
  // @ts-expect-error UmMoneyField.value must be string
  moneyField.value = 12.5
  // @ts-expect-error UmTransferList.items must be TransferListItem[]
  transferList.items = 'alpha'
  // @ts-expect-error unknown property on UmPhoneField
  phoneField.unknownProp = true

  return {
    valid: [validVariant, validInputVariant, validColor, validSize, validBackdrop, validOptions],
    invalid: [badVariant, badInputVariant, badColor, badSize, badBackdrop, badOptions],
  }
}

describe('web prop type checks', () => {
  it('compiles valid element properties and rejects invalid ones under tsc', () => {
    expect(typeof verifyWebPropTypes).toBe('function')
  })
})
