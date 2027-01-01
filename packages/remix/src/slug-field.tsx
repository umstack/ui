import '@umstack/core/css/slug-field'
import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, connectSlugField, SlugFieldState, syncSlugField } from '@umstack/core'
import type { AccessibilityProps, I18nContextValue, InputVariant, SlugFieldOptions } from '@umstack/core'
import { useI18n } from './i18n.js'

export type { SlugFieldLabels } from '@umstack/core'

export interface SlugFieldProps
  extends AccessibilityProps, Omit<SlugFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: InputVariant
  name?: string
  placeholder?: string
  onValueChange?: (value: string) => void
  class?: string
  mix?: MixValue<HTMLDivElement>
}

const fieldOptions = (props: SlugFieldProps, contextI18n: I18nContextValue): SlugFieldOptions => ({
  ...props,
  i18n: props.i18n ?? contextI18n,
  ariaLabel: props['aria-label'],
  ariaLabelledby: props['aria-labelledby'],
  ariaDescribedby: props['aria-describedby'],
})

export function SlugField(handle: Handle<SlugFieldProps>) {
  const contextI18n = useI18n(handle)
  const id = `${handle.id}-slug-field`
  const state = new SlugFieldState(id, fieldOptions(handle.props, contextI18n()))
  let root: HTMLDivElement | undefined
  const bind = ref((node: HTMLDivElement, signal) => {
    root = node
    const disconnect = connectSlugField(node, state, {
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
    handle.queueTask(() => { if (root) syncSlugField(root, view) })
    return (
      <div
        class={cls('slug-field', props.class)}
        data-variant={props.variant ?? 'flat'}
        data-disabled={props.disabled ? 'true' : undefined}
        data-required={props.required ? 'true' : undefined}
        data-invalid={view.error ? 'true' : undefined}
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}
      >
        {props.label && <label for={`${id}-input`} class="slug-field-label">{props.label}</label>}
        <div class="slug-field-box">
          {view.prefix && <span id={`${id}-prefix`} class="slug-field-prefix">{view.prefix}</span>}
          <input
            type="text"
            id={`${id}-input`}
            name={props.name}
            class="slug-field-input"
            autoComplete="off"
            spellCheck={false}
            defaultValue={view.value}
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
          {view.canFollowAgain && (
            <button type="button" class="slug-field-follow" disabled={props.disabled}>{view.followLabel}</button>
          )}
        </div>
        <div class="slug-field-helper">
          {props.description && <p id={`${id}-description`} class="slug-field-description">{props.description}</p>}
          <p id={`${id}-error`} class="slug-field-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
        </div>
        <p class="slug-field-status" role="status">{view.status}</p>
      </div>
    )
  }
}
