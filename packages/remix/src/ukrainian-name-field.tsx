import '@umstack/core/css/ukrainian-name-field'
import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, connectUkrainianNameField, syncUkrainianNameField, UkrainianNameFieldState } from '@umstack/core'
import type { AccessibilityProps, I18nContextValue, UkrainianNameFieldOptions, UkrainianNameValue } from '@umstack/core'
import { useI18n } from './i18n.js'

export type { UkrainianNameFieldLabels, UkrainianNameValue } from '@umstack/core'

export interface UkrainianNameFieldProps
  extends AccessibilityProps, Omit<UkrainianNameFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  onValueChange?: (value: UkrainianNameValue) => void
  class?: string
  mix?: MixValue<HTMLFieldSetElement>
}

const fieldOptions = (props: UkrainianNameFieldProps, contextI18n: I18nContextValue): UkrainianNameFieldOptions => ({
  ...props,
  i18n: props.i18n ?? contextI18n,
  ariaLabel: props['aria-label'],
  ariaLabelledby: props['aria-labelledby'],
  ariaDescribedby: props['aria-describedby'],
})

export function UkrainianNameField(handle: Handle<UkrainianNameFieldProps>) {
  const contextI18n = useI18n(handle)
  const id = `${handle.id}-uk-name`
  const state = new UkrainianNameFieldState(id, fieldOptions(handle.props, contextI18n()))
  let root: HTMLFieldSetElement | undefined
  const bind = ref((node: HTMLFieldSetElement, signal) => {
    root = node
    const disconnect = connectUkrainianNameField(node, state, {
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
    handle.queueTask(() => { if (root) syncUkrainianNameField(root, view) })
    return (
      <fieldset
        class={cls('uk-name-field', props.class)}
        aria-label={view.groupLabel}
        aria-labelledby={view.groupLabelledby}
        aria-describedby={view.describedBy}
        data-disabled={props.disabled ? 'true' : undefined}
        data-readonly={props.readOnly ? 'true' : undefined}
        data-required={props.required ? 'true' : undefined}
        data-invalid={view.error ? 'true' : undefined}
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}
      >
        {props.label && <legend id={`${id}-label`} class="uk-name-label">{props.label}</legend>}
        {props.description && <p id={`${id}-description`} class="uk-name-description">{props.description}</p>}
        <div class="uk-name-parts">
          {view.parts.map(part => (
            <div key={part.key} class="uk-name-part">
              <label for={part.id} class="uk-name-part-label">
                <span>{part.label}</span>
                {part.hint && <span class="uk-name-part-hint">{part.hint}</span>}
              </label>
              <input
                id={part.id}
                type="text"
                name={part.name}
                class="uk-name-input"
                data-name-part={part.key}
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
        <p id={`${id}-error`} class="uk-name-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
        <div class="uk-name-notice">
          <p class="uk-name-status" role="status">{view.status}</p>
          {view.canUndo && <button type="button" class="uk-name-undo">{view.undoLabel}</button>}
        </div>
      </fieldset>
    )
  }
}
