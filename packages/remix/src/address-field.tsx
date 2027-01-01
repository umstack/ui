import '@umstack/core/css/address-field'
import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { AddressFieldState, cls, connectAddressField, syncAddressField } from '@umstack/core'
import type { AccessibilityProps, AddressFieldOptions, AddressValue, I18nContextValue } from '@umstack/core'
import { useI18n } from './i18n.js'

export type { AddressFieldLabels, AddressValue } from '@umstack/core'

export interface AddressFieldProps
  extends AccessibilityProps, Omit<AddressFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  onValueChange?: (value: AddressValue) => void
  class?: string
  mix?: MixValue<HTMLFieldSetElement>
}

const fieldOptions = (props: AddressFieldProps, contextI18n: I18nContextValue): AddressFieldOptions => ({
  ...props,
  i18n: props.i18n ?? contextI18n,
  ariaLabel: props['aria-label'],
  ariaLabelledby: props['aria-labelledby'],
  ariaDescribedby: props['aria-describedby'],
})

export function AddressField(handle: Handle<AddressFieldProps>) {
  const contextI18n = useI18n(handle)
  const id = `${handle.id}-address-field`
  const state = new AddressFieldState(id, fieldOptions(handle.props, contextI18n()))
  let root: HTMLFieldSetElement | undefined
  const bind = ref((node: HTMLFieldSetElement, signal) => {
    root = node
    const disconnect = connectAddressField(node, state, {
      onValueChange: value => handle.props.onValueChange?.(value),
      render: () => { void handle.update() },
    })
    signal.addEventListener('abort', () => {
      disconnect()
      root = undefined
    }, { once: true })
  })

  return () => {
    const props = handle.props
    state.sync(fieldOptions(props, contextI18n()))
    const view = state.view
    handle.queueTask(() => { if (root) syncAddressField(root, view) })
    return (
      <fieldset
        class={cls('address-field', props.class)}
        aria-label={view.groupLabel}
        aria-labelledby={view.groupLabelledby}
        aria-describedby={view.describedBy}
        data-disabled={props.disabled ? 'true' : undefined}
        data-readonly={props.readOnly ? 'true' : undefined}
        data-required={props.required ? 'true' : undefined}
        data-invalid={view.error ? 'true' : undefined}
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}
      >
        {props.label && <legend id={`${id}-label`} class="address-field-label">{props.label}</legend>}
        {props.description && <p id={`${id}-description`} class="address-field-description">{props.description}</p>}
        <div class="address-field-grid">
          {view.parts.map(part => (
            <div key={part.key} class="address-field-part">
              <label for={part.id} class="address-field-part-label">{part.label}</label>
              <input
                id={part.id}
                type="text"
                inputMode={part.inputMode}
                name={part.name}
                class="address-field-input"
                data-address-part={part.key}
                autoComplete={part.autocomplete}
                defaultValue={part.value}
                disabled={props.disabled}
                readOnly={props.readOnly}
                required={view.behavior === 'native' && part.required}
                aria-required={view.behavior === 'aria' && part.required ? 'true' : undefined}
                aria-invalid={part.invalid ? 'true' : undefined}
                aria-describedby={part.describedBy}
              />
            </div>
          ))}
        </div>
        <p id={`${id}-error`} class="address-field-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
      </fieldset>
    )
  }
}
