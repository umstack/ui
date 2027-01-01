import { createEffect, createMemo, createSignal, createUniqueId, For, omit, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { connectPhoneField, PhoneFieldState, syncPhoneField } from '@umstack/core'
import type { I18nContextValue, InputVariant, PhoneFieldEntry, PhoneFieldOptions, Radius, Size } from '@umstack/core'
import { useI18n } from './i18n.js'
import { onConnected } from './on-connected.js'
import '@umstack/core/css/phone-field'

export type { PhoneFieldLabels } from '@umstack/core'

type FieldOptions = Omit<PhoneFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface PhoneFieldProps extends FieldOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof FieldOptions> {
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
}

const text = (value: unknown) => typeof value === 'string' ? value : undefined

const fieldOptions = (props: PhoneFieldProps, i18n: I18nContextValue): PhoneFieldOptions => ({
  value: props.value,
  defaultValue: props.defaultValue,
  defaultCountry: props.defaultCountry,
  countries: props.countries,
  locale: props.locale ?? i18n.locale,
  i18n,
  validate: props.validate,
  labels: props.labels,
  required: props.required,
  disabled: props.disabled,
  readOnly: props.readOnly,
  label: props.label,
  description: props.description,
  errorMessage: props.errorMessage,
  validationBehavior: props.validationBehavior,
  ariaLabel: text(props['aria-label']),
  ariaLabelledby: text(props['aria-labelledby']),
  ariaDescribedby: text(props['aria-describedby']),
})

export function PhoneField(props: PhoneFieldProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const rest = omit(
    props,
    'value', 'defaultValue', 'defaultCountry', 'countries', 'locale', 'i18n', 'validate', 'labels', 'required', 'disabled', 'readOnly',
    'label', 'description', 'errorMessage', 'validationBehavior', 'aria-label', 'aria-labelledby', 'aria-describedby',
    'variant', 'size', 'radius', 'fullWidth', 'name', 'placeholder', 'autoComplete', 'onValueChange', 'onCountryChange', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-phone-field`
  const state = untrack(() => new PhoneFieldState(id, fieldOptions(props, i18n())))
  const [version, setVersion] = createSignal(0)
  let root: HTMLDivElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(fieldOptions(props, i18n()))
    return state.view
  })
  const codes = createMemo(() => view().entries.map(entry => entry.code))
  const entries = createMemo(() => new Map(view().entries.map(entry => [entry.code, entry])))

  createEffect(view, () => { if (root) syncPhoneField(root, state) })
  onConnected(flushChanges => connectPhoneField(root!, state, {
    onValueChange: value => props.onValueChange?.(value),
    onCountryChange: country => props.onCountryChange?.(country),
    render: () => {
      setVersion(value => value + 1)
      flushChanges()
    },
  }))

  return (
    <div
      {...rest}
      ref={node => {
        root = node
        untrack(() => { if (typeof props.ref === 'function') props.ref(node) })
      }}
      class={['phone-field', props.class]}
      role="group"
      aria-label={view().groupLabel}
      aria-labelledby={view().groupLabelledby}
      data-variant={props.variant ?? 'flat'}
      data-size={props.size ?? 'md'}
      data-radius={props.radius}
      data-full-width={props.fullWidth ?? true ? 'true' : undefined}
      data-disabled={props.disabled ? 'true' : undefined}
      data-required={props.required ? 'true' : undefined}
      data-invalid={view().error ? 'true' : undefined}
    >
      <Show when={props.label}>
        <label id={`${id}-label`} for={`${id}-input`} class="phone-field-label">{props.label}</label>
      </Show>
      <div class="phone-field-control">
        <button
          type="button"
          class="phone-field-country"
          aria-label={view().countryLabel}
          aria-haspopup="dialog"
          aria-expanded={view().open ? 'true' : 'false'}
          aria-controls={`${id}-popup`}
          disabled={view().locked}
        >
          <span dir="ltr">{view().countryText}</span>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
        <div id={`${id}-popup`} class="phone-field-popup" popover="manual" role="dialog" dir={i18n().hasProvider ? i18n().direction : undefined} aria-label={view().labels.country}>
          <input
            type="text"
            class="phone-field-search"
            role="combobox"
            autocomplete="off"
            autocapitalize="none"
            spellcheck="false"
            enterkeyhint="go"
            aria-autocomplete="list"
            aria-haspopup="listbox"
            aria-expanded={view().entries.length > 0 ? 'true' : 'false'}
            aria-controls={`${id}-list`}
            aria-activedescendant={view().activeId}
            aria-label={view().labels.search}
            placeholder={view().labels.search}
          />
          <div id={`${id}-list`} class="phone-field-list" role="listbox" aria-label={view().labels.country} hidden={!view().entries.length}>
            <For each={codes()}>{code => {
              // Keyed by country, so moving the highlight does not rebuild the list.
              const entry = createMemo<PhoneFieldEntry>(previous => entries().get(code) ?? previous!)
              return (
                <div
                  id={entry().id}
                  class="phone-field-option"
                  role="option"
                  aria-selected={entry().selected ? 'true' : 'false'}
                  data-country={code}
                  data-active={entry().active ? 'true' : undefined}
                >
                  <span class="phone-field-option-name">{entry().name}</span>
                  <span class="phone-field-option-code" dir="ltr">{entry().callingCode}</span>
                </div>
              )
            }}</For>
          </div>
          <p class="phone-field-empty" aria-hidden="true" hidden={view().entries.length > 0}>{view().labels.empty}</p>
        </div>
        <input
          type="tel"
          id={`${id}-input`}
          class="phone-field-input"
          dir="ltr"
          autocomplete={props.autoComplete ?? 'tel'}
          value={view().text}
          placeholder={props.placeholder}
          disabled={props.disabled}
          readonly={props.readOnly}
          required={view().behavior === 'native' && props.required}
          aria-required={view().behavior === 'aria' && props.required ? 'true' : undefined}
          aria-label={view().inputLabel}
          aria-labelledby={props['aria-labelledby']}
          aria-describedby={view().describedBy}
          aria-invalid={view().error ? 'true' : undefined}
        />
      </div>
      <input type="hidden" class="phone-field-value" name={props.name} value={view().value} disabled={props.disabled} />
      <Show when={props.description}>
        <p id={`${id}-description`} class="phone-field-description">{props.description}</p>
      </Show>
      <p id={`${id}-error`} class="phone-field-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
      <p class="phone-field-status" role="status">{view().status}</p>
    </div>
  )
}
