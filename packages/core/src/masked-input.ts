import { mergeAriaIds } from './a11y.js'
import { InputMask } from './input-mask.js'
import type { InputMaskOptions } from './input-mask-controller.js'
import type { InputMaskDefinition } from './input-mask.js'
import type { InputVariant, LabelPlacement, Radius, SemanticColor, Size } from './types.js'

/** Props that MaskedInput has in every adapter. */
export interface MaskedInputOptions extends InputMaskOptions {
  /** Form field name. */
  name?: string
  label?: string
  description?: string
  errorMessage?: string
  placeholder?: string
  /** Autofill hint for the visible field, such as `bday`. Default `off`. */
  autoComplete?: string
  /** On-screen keyboard. Follows the mask by default. */
  inputMode?: InputMaskDefinition['inputMode']
  required?: boolean
  disabled?: boolean
  readOnly?: boolean
  variant?: InputVariant
  color?: SemanticColor
  size?: Size
  radius?: Radius
  labelPlacement?: LabelPlacement
}

export interface MaskedInputView {
  /** Text for the first render. Afterwards `InputMaskController` owns the live value. */
  masked: string
  submitted: string
  inputMode: NonNullable<InputMaskDefinition['inputMode']>
  helper: string | undefined
  describedBy: string | undefined
}

/** What every adapter derives from its props. The field's current value is not part of it. */
export function maskedInputView(id: string, options: MaskedInputOptions, ariaDescribedby?: string): MaskedInputView {
  const mask = new InputMask(options.mask)
  const { value, masked } = mask.format(options.value ?? options.defaultValue ?? '')
  const helper = options.errorMessage || options.description || undefined
  return {
    masked,
    submitted: options.submitValue === 'masked' ? masked : value,
    inputMode: options.inputMode ?? mask.inputMode,
    helper,
    describedBy: mergeAriaIds(ariaDescribedby, helper ? `${id}-helper` : undefined),
  }
}
