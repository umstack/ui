import '@umstack/core/css/unit-field'
import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, connectUnitField, syncUnitField, UnitFieldState } from '@umstack/core'
import type { AccessibilityProps, I18nContextValue, InputVariant, UnitFieldOptions } from '@umstack/core'
import { useI18n } from './i18n.js'

export type { UnitFieldLabels, UnitOption } from '@umstack/core'

export interface UnitFieldProps
  extends AccessibilityProps, Omit<UnitFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: InputVariant
  name?: string
  unitName?: string
  placeholder?: string
  onValueChange?: (value: string) => void
  onUnitChange?: (unit: string) => void
  class?: string
  mix?: MixValue<HTMLDivElement>
}

const fieldOptions = (props: UnitFieldProps, contextI18n: I18nContextValue): UnitFieldOptions => ({
  ...props,
  i18n: props.i18n ?? contextI18n,
  ariaLabel: props['aria-label'],
  ariaLabelledby: props['aria-labelledby'],
  ariaDescribedby: props['aria-describedby'],
})

export function UnitField(handle: Handle<UnitFieldProps>) {
  const contextI18n = useI18n(handle)
  const id = `${handle.id}-unit-field`
  const state = new UnitFieldState(id, fieldOptions(handle.props, contextI18n()))
  let root: HTMLDivElement | undefined
  const bind = ref((node: HTMLDivElement, signal) => {
    root = node
    const disconnect = connectUnitField(node, state, {
      onValueChange: value => handle.props.onValueChange?.(value),
      onUnitChange: unit => handle.props.onUnitChange?.(unit),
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
    handle.queueTask(() => { if (root) syncUnitField(root, view) })
    return (
      <div
        class={cls('unit-field', props.class)}
        data-variant={props.variant ?? 'flat'}
        data-disabled={props.disabled ? 'true' : undefined}
        data-required={props.required ? 'true' : undefined}
        data-invalid={view.error ? 'true' : undefined}
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}
      >
        {props.label && <label for={`${id}-input`} class="unit-field-label">{props.label}</label>}
        <div class="unit-field-box">
          <input
            type="text"
            inputMode="decimal"
            id={`${id}-input`}
            class="unit-field-input"
            autoComplete="off"
            defaultValue={view.text}
            placeholder={props.placeholder}
            disabled={props.disabled}
            readOnly={props.readOnly}
            required={view.behavior === 'native' && props.required}
            aria-required={view.behavior === 'aria' && props.required ? 'true' : undefined}
            aria-label={view.inputLabel}
            aria-labelledby={props['aria-labelledby']}
            aria-describedby={view.describedBy}
            aria-invalid={view.error ? 'true' : undefined}
          />
          {view.units.length > 0 ? (
            <select class="unit-field-select" aria-label={view.unitSelectLabel} value={view.unit} disabled={view.locked}>
              {view.units.map(opt => <option key={opt.value} value={opt.value}>{opt.symbol}</option>)}
            </select>
          ) : (
            view.symbol && <span class="unit-field-symbol" aria-hidden="true">{view.symbol}</span>
          )}
        </div>
        <div class="unit-field-helper">
          {props.description && <p id={`${id}-description`} class="unit-field-description">{props.description}</p>}
          <p id={`${id}-error`} class="unit-field-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
        </div>
        {view.units.length === 0 && view.unitName && <span id={`${id}-unit`} class="unit-field-note">{view.unitName}</span>}
        <p class="unit-field-status" role="status">{view.status}</p>
        <input type="hidden" class="unit-field-value" name={props.name} value={view.value} disabled={props.disabled} />
        <input type="hidden" class="unit-field-unit-value" name={props.unitName} value={view.unit} disabled={props.disabled} />
      </div>
    )
  }
}
