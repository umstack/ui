import '@umstack/core/css/rating'
import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, connectRating, RatingState, syncRating } from '@umstack/core'
import type { AccessibilityProps, I18nContextValue, RatingOptions } from '@umstack/core'
import { useI18n } from './i18n.js'

export type { RatingLabels, RatingVariant } from '@umstack/core'

export interface RatingProps
  extends AccessibilityProps, Omit<RatingOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  onValueChange?: (value: number | null) => void
  class?: string
  mix?: MixValue<HTMLFieldSetElement>
}

const STAR_PATH = 'M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5L2.6 9.3l6.5-.9L12 2.5z'

const fieldOptions = (props: RatingProps, contextI18n: I18nContextValue): RatingOptions => ({
  ...props,
  i18n: props.i18n ?? contextI18n,
  ariaLabel: props['aria-label'],
  ariaLabelledby: props['aria-labelledby'],
  ariaDescribedby: props['aria-describedby'],
})

export function Rating(handle: Handle<RatingProps>) {
  const contextI18n = useI18n(handle)
  const id = `${handle.id}-rating`
  const state = new RatingState(id, fieldOptions(handle.props, contextI18n()))
  let root: HTMLFieldSetElement | undefined
  const bind = ref((node: HTMLFieldSetElement, signal) => {
    root = node
    const disconnect = connectRating(node, state, {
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
    handle.queueTask(() => { if (root) syncRating(root, view) })
    return (
      <fieldset
        class={cls('rating', props.class)}
        aria-label={view.groupLabel}
        aria-labelledby={view.groupLabelledby}
        aria-describedby={view.describedBy}
        data-variant={view.variant}
        data-disabled={props.disabled ? 'true' : undefined}
        data-readonly={props.readOnly ? 'true' : undefined}
        data-required={props.required ? 'true' : undefined}
        data-invalid={view.error ? 'true' : undefined}
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}
      >
        {props.label && <legend id={`${id}-label`} class="rating-label">{props.label}</legend>}
        <div class="rating-row">
          <div class="rating-items">
            {view.items.map(item => (
              <label
                key={item.value}
                for={item.id}
                class="rating-item"
                data-checked={item.checked ? 'true' : undefined}
                data-filled={item.filled ? 'true' : undefined}
              >
                <input
                  id={item.id}
                  type="radio"
                  name={view.inputName}
                  value={item.value}
                  class="rating-input"
                  checked={item.checked}
                  disabled={props.disabled}
                  required={view.required}
                  aria-label={item.label}
                />
                {view.variant === 'star' ? (
                  <svg class="rating-star-icon" viewBox="0 0 24 24" aria-hidden="true">
                    <path d={STAR_PATH} fill={item.filled ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="1.75" />
                  </svg>
                ) : (
                  <span class="rating-number" aria-hidden="true">{item.value}</span>
                )}
              </label>
            ))}
          </div>
          {view.canClear && (
            <button type="button" class="rating-clear" disabled={props.disabled}>{view.clearLabel}</button>
          )}
        </div>
        {props.description && <p id={`${id}-description`} class="rating-description">{props.description}</p>}
        <p id={`${id}-error`} class="rating-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
        <p class="rating-status" role="status">{view.status}</p>
      </fieldset>
    )
  }
}
