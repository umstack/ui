import '@umstack/core/css/password-field'
import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, connectPasswordField, PasswordFieldState, syncPasswordField } from '@umstack/core'
import type { AccessibilityProps, I18nContextValue, InputVariant, PasswordFieldOptions } from '@umstack/core'
import { useI18n } from './i18n.js'

export type { PasswordFieldLabels, PasswordPurpose, PasswordRule } from '@umstack/core'

export interface PasswordFieldProps
  extends AccessibilityProps, Omit<PasswordFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: InputVariant
  name?: string
  placeholder?: string
  onValueChange?: (value: string) => void
  class?: string
  mix?: MixValue<HTMLDivElement>
}

const fieldOptions = (props: PasswordFieldProps, contextI18n: I18nContextValue): PasswordFieldOptions => ({
  ...props,
  i18n: props.i18n ?? contextI18n,
  ariaLabel: props['aria-label'],
  ariaLabelledby: props['aria-labelledby'],
  ariaDescribedby: props['aria-describedby'],
})

export function PasswordField(handle: Handle<PasswordFieldProps>) {
  const contextI18n = useI18n(handle)
  const id = `${handle.id}-password-field`
  const state = new PasswordFieldState(id, fieldOptions(handle.props, contextI18n()))
  let root: HTMLDivElement | undefined
  const bind = ref((node: HTMLDivElement, signal) => {
    root = node
    const disconnect = connectPasswordField(node, state, {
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
    handle.queueTask(() => { if (root) syncPasswordField(root, view) })
    return (
      <div
        class={cls('password-field', props.class)}
        data-variant={props.variant ?? 'flat'}
        data-disabled={props.disabled ? 'true' : undefined}
        data-required={props.required ? 'true' : undefined}
        data-invalid={view.error ? 'true' : undefined}
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}
      >
        {props.label && <label for={`${id}-input`} class="password-field-label">{props.label}</label>}
        <div class="password-field-box">
          <input
            type={view.inputType as 'text'}
            id={`${id}-input`}
            name={props.name}
            class="password-field-input"
            autoComplete={view.autocomplete}
            autoCapitalize="none"
            spellCheck={false}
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
          <button
            type="button"
            class="password-field-toggle"
            aria-controls={`${id}-input`}
            aria-label={view.toggleLabel}
            disabled={props.disabled}
          >
            {view.toggleLabel}
          </button>
        </div>
        {view.rules.length > 0 && (
          <ul id={`${id}-rules`} class="password-field-rules" aria-label={view.rulesHeading}>
            {view.rules.map(rule => (
              <li key={rule.id} class="password-field-rule" data-met={rule.met ? 'true' : 'false'}>
                <span class="password-field-rule-mark" aria-hidden="true">{rule.met ? '✓' : '•'}</span>
                <span class="password-field-sr-only">{rule.stateText}: </span>
                <span>{rule.label}</span>
              </li>
            ))}
          </ul>
        )}
        <div class="password-field-helper">
          {props.description && <p id={`${id}-description`} class="password-field-description">{props.description}</p>}
          <p id={`${id}-error`} class="password-field-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
        </div>
        <p class="password-field-status" role="status">{view.status}</p>
      </div>
    )
  }
}
