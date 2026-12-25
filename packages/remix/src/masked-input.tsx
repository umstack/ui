import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, InputMaskController, maskedInputView } from '@umstack/core'
import type { AccessibilityProps, InputMaskValue, MaskedInputOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/input'
import '@umstack/core/css/masked-input'

export type { InputMaskDefinition, InputMaskPreset, InputMaskSlot, InputMaskSource, InputMaskValue } from '@umstack/core'

export interface MaskedInputProps extends AccessibilityProps, MaskedInputOptions {
  /** Receives the raw value, then the shown text and whether every slot is filled. */
  onValueChange?: (value: string, details: InputMaskValue) => void
  class?: string
  mix?: MixValue<HTMLDivElement>
}

export function MaskedInput(handle: Handle<MaskedInputProps>) {
  const contextI18n = useI18n(handle)
  const id = `${handle.id}-masked-input`
  const resolveOptions = (props: MaskedInputProps): MaskedInputProps => ({ ...props, i18n: props.i18n ?? contextI18n() })
  // The controller owns the live values, so the markup only supplies the first ones.
  const initial = maskedInputView(id, resolveOptions(handle.props))
  let controller: InputMaskController | undefined
  const bind = ref((node: HTMLDivElement, signal) => {
    const [input, hiddenInput] = node.querySelectorAll('input')
    const current = new InputMaskController(input!, resolveOptions(handle.props), {
      hiddenInput,
      onValueChange: details => handle.props.onValueChange?.(details.value, details),
      onSettle: () => { void handle.update() },
    })
    controller = current
    signal.addEventListener('abort', () => {
      current.dispose()
      controller = undefined
    }, { once: true })
  })

  return () => {
    const props = resolveOptions(handle.props)
    const { label, labelPlacement = 'outside', errorMessage, disabled, required } = props
    const view = maskedInputView(id, props, props['aria-describedby'])
    const labelElement = label ? <label for={id} class="input-label">{label}</label> : null
    handle.queueTask(() => controller?.update(props))
    return (
      <div class={cls('input-wrapper masked-input-wrapper', props.class)}
        data-variant={props.variant} data-color={props.color} data-size={props.size} data-radius={props.radius}
        data-label-placement={labelPlacement} data-disabled={disabled ? 'true' : undefined}
        data-required={required ? 'true' : undefined} data-invalid={errorMessage ? 'true' : undefined}
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}>
        {labelPlacement !== 'inside' && labelElement}
        <div class="input-field-wrapper">
          {labelPlacement === 'inside' && labelElement}
          <div class="input-inner-wrapper">
            <input type="text" id={id} class="input" dir="ltr" inputMode={view.inputMode} autoComplete={props.autoComplete ?? 'off'}
              autoCapitalize="none" autoCorrect="off" spellCheck={false} defaultValue={initial.masked} placeholder={props.placeholder}
              disabled={disabled} readOnly={props.readOnly} required={required}
              aria-label={props['aria-label']} aria-labelledby={props['aria-labelledby']} aria-describedby={view.describedBy}
              aria-invalid={errorMessage ? 'true' : undefined} />
            <input type="hidden" name={props.name} defaultValue={initial.submitted} disabled={disabled} />
          </div>
        </div>
        {view.helper && (
          <div class="input-helper" id={`${id}-helper`}>
            <span class={errorMessage ? 'input-error' : 'input-description'}>{view.helper}</span>
          </div>
        )}
      </div>
    )
  }
}
