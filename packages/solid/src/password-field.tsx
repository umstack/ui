import '@umstack/core/css/password-field'
import { createEffect, createMemo, createSignal, createUniqueId, For, omit, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { connectPasswordField, PasswordFieldState, syncPasswordField } from '@umstack/core'
import type { I18nContextValue, InputVariant, PasswordFieldOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import { onConnected } from './on-connected.js'

export type { PasswordFieldLabels, PasswordPurpose, PasswordRule } from '@umstack/core'

type FieldOptions = Omit<PasswordFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface PasswordFieldProps
  extends FieldOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof FieldOptions> {
  variant?: InputVariant
  name?: string
  placeholder?: string
  onValueChange?: (value: string) => void
}

const text = (value: unknown) => typeof value === 'string' ? value : undefined

const fieldOptions = (props: PasswordFieldProps, i18n: I18nContextValue): PasswordFieldOptions => ({
  value: props.value,
  defaultValue: props.defaultValue,
  purpose: props.purpose,
  autocomplete: props.autocomplete,
  rules: props.rules,
  minLength: props.minLength,
  maxLength: props.maxLength,
  labels: props.labels,
  i18n,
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

export function PasswordField(props: PasswordFieldProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const rest = omit(
    props,
    'value', 'defaultValue', 'purpose', 'autocomplete', 'rules', 'minLength', 'maxLength', 'labels', 'i18n',
    'required', 'disabled', 'readOnly', 'label', 'description', 'errorMessage', 'validationBehavior',
    'aria-label', 'aria-labelledby', 'aria-describedby', 'variant', 'name', 'placeholder', 'onValueChange', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-password-field`
  const state = untrack(() => new PasswordFieldState(id, fieldOptions(props, i18n())))
  const [version, setVersion] = createSignal(0)
  let root: HTMLDivElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(fieldOptions(props, i18n()))
    return state.view
  })

  createEffect(view, current => { if (root) syncPasswordField(root, current) })
  onConnected(flushChanges => connectPasswordField(root!, state, {
    onValueChange: value => props.onValueChange?.(value),
    render: () => {
      setVersion(v => v + 1)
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
      class={['password-field', props.class]}
      data-variant={props.variant ?? 'flat'}
      data-disabled={props.disabled ? 'true' : undefined}
      data-required={props.required ? 'true' : undefined}
      data-invalid={view().error ? 'true' : undefined}
    >
      <Show when={props.label}>
        <label for={`${id}-input`} class="password-field-label">{props.label}</label>
      </Show>
      <div class="password-field-box">
        <input
          type={view().inputType}
          id={`${id}-input`}
          name={props.name}
          class="password-field-input"
          autocomplete={view().autocomplete}
          autocapitalize="none"
          spellcheck="false"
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
        <button
          type="button"
          class="password-field-toggle"
          aria-controls={`${id}-input`}
          aria-label={view().toggleLabel}
          disabled={props.disabled}
        >
          {view().toggleLabel}
        </button>
      </div>
      <Show when={view().rules.length > 0}>
        <ul id={`${id}-rules`} class="password-field-rules" aria-label={view().rulesHeading}>
          <For each={view().rules} keyed={rule => rule.id}>
            {rule => (
              <li class="password-field-rule" data-met={rule().met ? 'true' : 'false'}>
                <span class="password-field-rule-mark" aria-hidden="true">{rule().met ? '✓' : '•'}</span>
                <span class="password-field-sr-only">{rule().stateText}: </span>
                <span>{rule().label}</span>
              </li>
            )}
          </For>
        </ul>
      </Show>
      <div class="password-field-helper">
        <Show when={props.description}>
          <p id={`${id}-description`} class="password-field-description">{props.description}</p>
        </Show>
        <p id={`${id}-error`} class="password-field-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
      </div>
      <p class="password-field-status" role="status">{view().status}</p>
    </div>
  )
}
