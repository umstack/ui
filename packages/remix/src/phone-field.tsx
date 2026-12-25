import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, connectPhoneField, PhoneFieldState, syncPhoneField } from '@umstack/core'
import type { AccessibilityProps, I18nContextValue, InputVariant, PhoneFieldOptions, Radius, Size } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/phone-field'

export type { PhoneFieldLabels } from '@umstack/core'

export interface PhoneFieldProps
  extends AccessibilityProps, Omit<PhoneFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  dir?: 'ltr' | 'rtl' | 'auto'
  variant?: InputVariant
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  name?: string
  placeholder?: string
  /** Defaults to `tel`, a full international number. */
  autoComplete?: string
  /** Receives the international number typed so far, such as `+380671234567`, or an empty string. */
  onValueChange?: (value: string) => void
  /** Receives the ISO region code after the user picks a country or types a number from another one. */
  onCountryChange?: (country: string | undefined) => void
  class?: string
  mix?: MixValue<HTMLDivElement>
}

const fieldOptions = (props: PhoneFieldProps, contextI18n: I18nContextValue): PhoneFieldOptions => {
  const i18n = props.i18n ?? contextI18n
  return {
    ...props,
    i18n,
    locale: props.locale ?? i18n.locale,
    ariaLabel: props['aria-label'],
    ariaLabelledby: props['aria-labelledby'],
    ariaDescribedby: props['aria-describedby'],
  }
}

export function PhoneField(handle: Handle<PhoneFieldProps>) {
  const contextI18n = useI18n(handle)
  const id = `${handle.id}-phone-field`
  const state = new PhoneFieldState(id, fieldOptions(handle.props, contextI18n()))
  let root: HTMLDivElement | undefined
  const bind = ref((node: HTMLDivElement, signal) => {
    root = node
    const disconnect = connectPhoneField(node, state, {
      onValueChange: value => handle.props.onValueChange?.(value),
      onCountryChange: country => handle.props.onCountryChange?.(country),
      render: () => { void handle.update() },
    })
    signal.addEventListener('abort', () => {
      disconnect()
      root = undefined
    }, { once: true })
  })

  return () => {
    const props = handle.props
    const resolvedI18n = props.i18n ?? contextI18n()
    const { variant = 'flat', size = 'md', radius, fullWidth = true } = props
    state.sync(fieldOptions(props, resolvedI18n))
    const view = state.view
    handle.queueTask(() => { if (root) syncPhoneField(root, state) })
    // The number field stays uncontrolled: Remix would restore the old text after each key and lose the cursor.
    return (
      <div class={cls('phone-field', props.class)} role="group" aria-label={view.groupLabel} aria-labelledby={view.groupLabelledby}
        data-variant={variant} data-size={size} data-radius={radius} data-full-width={fullWidth ? 'true' : undefined}
        data-disabled={props.disabled ? 'true' : undefined} data-required={props.required ? 'true' : undefined}
        data-invalid={view.error ? 'true' : undefined}
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}>
        {props.label && <label id={`${id}-label`} for={`${id}-input`} class="phone-field-label">{props.label}</label>}
        <div class="phone-field-control">
          <button type="button" class="phone-field-country" aria-label={view.countryLabel} aria-haspopup="dialog"
            aria-expanded={view.open ? 'true' : 'false'} aria-controls={`${id}-popup`} disabled={view.locked}>
            <span dir="ltr">{view.countryText}</span>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
          <div id={`${id}-popup`} dir={props.dir ?? (resolvedI18n.hasProvider ? resolvedI18n.direction : undefined)} class="phone-field-popup" popover="manual" role="dialog" aria-label={view.labels.country}>
            <input type="text" class="phone-field-search" role="combobox" autoComplete="off" autoCapitalize="none" spellCheck={false}
              enterKeyHint="go" aria-autocomplete="list" aria-haspopup="listbox" aria-expanded={view.entries.length > 0 ? 'true' : 'false'}
              aria-controls={`${id}-list`} aria-activedescendant={view.activeId} aria-label={view.labels.search} placeholder={view.labels.search} />
            <div id={`${id}-list`} class="phone-field-list" role="listbox" aria-label={view.labels.country} hidden={!view.entries.length}>
              {view.entries.map(entry => (
                <div key={entry.code} id={entry.id} class="phone-field-option" role="option" aria-selected={entry.selected ? 'true' : 'false'}
                  data-country={entry.code} data-active={entry.active ? 'true' : undefined}>
                  <span class="phone-field-option-name">{entry.name}</span>
                  <span class="phone-field-option-code" dir="ltr">{entry.callingCode}</span>
                </div>
              ))}
            </div>
            <p class="phone-field-empty" aria-hidden="true" hidden={view.entries.length > 0}>{view.labels.empty}</p>
          </div>
          <input type="tel" id={`${id}-input`} class="phone-field-input" dir="ltr" autoComplete={props.autoComplete ?? 'tel'}
            defaultValue={view.text} placeholder={props.placeholder} disabled={props.disabled} readOnly={props.readOnly}
            required={view.behavior === 'native' && props.required}
            aria-required={view.behavior === 'aria' && props.required ? 'true' : undefined}
            aria-label={view.inputLabel} aria-labelledby={props['aria-labelledby']} aria-describedby={view.describedBy}
            aria-invalid={view.error ? 'true' : undefined} />
        </div>
        <input type="hidden" class="phone-field-value" name={props.name} value={view.value} disabled={props.disabled} />
        {props.description && <p id={`${id}-description`} class="phone-field-description">{props.description}</p>}
        <p id={`${id}-error`} class="phone-field-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
        <p class="phone-field-status" role="status">{view.status}</p>
      </div>
    )
  }
}
