import '@umstack/core/css/cascading-select'
import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { CascadingSelectState, cls, connectCascadingSelect, syncCascadingSelect } from '@umstack/core'
import type { AccessibilityProps, CascadingSelectOptions, I18nContextValue } from '@umstack/core'
import { useI18n } from './i18n.js'

export type { CascadingSelectLabels, CascadingSelectLevel, CascadingSelectOption } from '@umstack/core'

export interface CascadingSelectProps
  extends AccessibilityProps, Omit<CascadingSelectOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  onValueChange?: (value: string[]) => void
  class?: string
  mix?: MixValue<HTMLFieldSetElement>
}

const fieldOptions = (props: CascadingSelectProps, contextI18n: I18nContextValue): CascadingSelectOptions => ({
  ...props,
  i18n: props.i18n ?? contextI18n,
  ariaLabel: props['aria-label'],
  ariaLabelledby: props['aria-labelledby'],
  ariaDescribedby: props['aria-describedby'],
})

export function CascadingSelect(handle: Handle<CascadingSelectProps>) {
  const contextI18n = useI18n(handle)
  const id = `${handle.id}-cascading-select`
  const state = new CascadingSelectState(id, fieldOptions(handle.props, contextI18n()))
  let root: HTMLFieldSetElement | undefined
  const bind = ref((node: HTMLFieldSetElement, signal) => {
    root = node
    const disconnect = connectCascadingSelect(node, state, {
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
    handle.queueTask(() => { if (root) syncCascadingSelect(root, view) })
    return (
      <fieldset
        class={cls('cascading-select', props.class)}
        aria-label={view.groupLabel}
        aria-labelledby={view.groupLabelledby}
        aria-describedby={view.describedBy}
        data-disabled={props.disabled ? 'true' : undefined}
        data-readonly={props.readOnly ? 'true' : undefined}
        data-required={props.required ? 'true' : undefined}
        data-invalid={view.error ? 'true' : undefined}
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}
      >
        {props.label && <legend id={`${id}-label`} class="cascading-select-label">{props.label}</legend>}
        {props.description && <p id={`${id}-description`} class="cascading-select-description">{props.description}</p>}
        <div class="cascading-select-levels">
          {view.levels.map(level => (
            <div key={level.id} class="cascading-select-level" data-status={level.status}>
              <label for={level.selectId} class="cascading-select-level-label">{level.label}</label>
              <select
                id={level.selectId}
                name={level.hiddenValue === undefined ? level.name : undefined}
                class="cascading-select-control"
                data-level-index={level.index}
                value={level.value}
                disabled={level.selectDisabled}
                required={view.behavior === 'native' && level.required}
                aria-required={view.behavior === 'aria' && level.required ? 'true' : undefined}
                aria-busy={level.busy ? 'true' : undefined}
                aria-invalid={level.error ? 'true' : undefined}
              >
                <option value="">{level.placeholder}</option>
                {level.options.map(opt => (
                  <option key={opt.value} value={opt.value} disabled={opt.disabled}>{opt.label}</option>
                ))}
              </select>
              {level.error && (
                <div class="cascading-select-level-error">
                  <span class="cascading-select-level-error-text">{level.error}</span>
                  <button
                    type="button"
                    class="cascading-select-retry"
                    data-cascade-retry={level.index}
                    disabled={props.disabled || props.readOnly}
                  >
                    {level.retryLabel}
                  </button>
                </div>
              )}
              {level.emptyText && <span class="cascading-select-empty">{level.emptyText}</span>}
              {level.hiddenValue !== undefined && <input type="hidden" name={level.name} value={level.hiddenValue} />}
            </div>
          ))}
        </div>
        <p id={`${id}-error`} class="cascading-select-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
        <p class="cascading-select-status" role="status">{view.status}</p>
      </fieldset>
    )
  }
}
