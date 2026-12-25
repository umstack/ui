import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, connectNaturalDateInput, NaturalDateInputState, syncNaturalDateInput, xIcon } from '@umstack/core'
import type {
  AccessibilityProps,
  InputVariant,
  NaturalDateInputOptions,
  Radius,
  SemanticColor,
  Size,
} from '@umstack/core'
import '@umstack/core/css/natural-date-input'
import { useI18n } from './i18n.js'

export type { NaturalDateInputLabels } from '@umstack/core'

export interface NaturalDateInputProps
  extends AccessibilityProps, Omit<NaturalDateInputOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: InputVariant
  color?: SemanticColor
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  /** Form field name that receives the accepted ISO date (`YYYY-MM-DD`). */
  name?: string
  placeholder?: string
  /** Called with the accepted ISO date (`YYYY-MM-DD`), or `''` when cleared. */
  onValueChange?: (value: string) => void
  class?: string
  mix?: MixValue<HTMLDivElement>
}

const fieldOptions = (props: NaturalDateInputProps, contextI18n: ReturnType<ReturnType<typeof useI18n>>): NaturalDateInputOptions => {
  const resolvedI18n = props.i18n ?? contextI18n
  return {
    ...props,
    locale: props.locale ?? resolvedI18n.locale,
    i18n: resolvedI18n,
    ariaLabel: props['aria-label'],
    ariaLabelledby: props['aria-labelledby'],
    ariaDescribedby: props['aria-describedby'],
  }
}

export function NaturalDateInput(handle: Handle<NaturalDateInputProps>) {
  const id = `${handle.id}-natural-date-input`
  const getI18n = useI18n(handle)
  const state = new NaturalDateInputState(id, fieldOptions(handle.props, getI18n()))
  let root: HTMLDivElement | undefined

  const bind = ref((node: HTMLDivElement, signal) => {
    root = node
    const disconnect = connectNaturalDateInput(node, state, {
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
    const { variant = 'flat', color = 'default', size = 'md', radius, fullWidth = true, disabled } = props
    state.sync(fieldOptions(props, getI18n()))
    const view = state.view
    handle.queueTask(() => { if (root) syncNaturalDateInput(root, view) })

    return (
      <div
        class={cls('natural-date-input', props.class)}
        data-variant={variant}
        data-color={color}
        data-size={size}
        data-radius={radius}
        data-full-width={fullWidth ? 'true' : undefined}
        data-disabled={disabled ? 'true' : undefined}
        data-required={props.required ? 'true' : undefined}
        data-invalid={view.error ? 'true' : undefined}
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}
      >
        {props.label && <label for={`${id}-input`} class="natural-date-input-label">{props.label}</label>}
        <div class="natural-date-input-frame">
          <input
            key="input"
            type="text"
            id={`${id}-input`}
            class="natural-date-input-field"
            autoComplete="off"
            value={view.text}
            placeholder={props.placeholder}
            disabled={disabled}
            readOnly={props.readOnly}
            required={view.behavior === 'native' && props.required}
            aria-required={view.behavior === 'aria' && props.required ? 'true' : undefined}
            aria-label={view.inputLabel}
            aria-labelledby={props['aria-labelledby']}
            aria-describedby={view.describedBy}
            aria-invalid={view.error ? 'true' : undefined}
          />
          {view.showClear && (
            <button
              type="button"
              class="natural-date-input-clear"
              data-natural-date-clear="true"
              aria-label={view.clearLabel}
              disabled={view.locked}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d={xIcon} />
              </svg>
            </button>
          )}
        </div>
        {view.pending && (
          <div
            id={`${id}-preview`}
            class="natural-date-input-preview"
            data-invalid={view.pending.canAccept ? undefined : 'true'}
          >
            <div class="natural-date-input-preview-body">
              <span class="natural-date-input-preview-text">{view.pending.label}</span>
              <span class="natural-date-input-preview-meta">
                <code class="natural-date-input-preview-iso">{view.pending.iso}</code>
                <span class="natural-date-input-preview-hint">{view.pending.problem || view.hint}</span>
              </span>
            </div>
            <button
              type="button"
              class="natural-date-input-accept"
              data-natural-date-accept="true"
              disabled={!view.pending.canAccept}
            >
              {view.acceptLabel}
            </button>
          </div>
        )}
        <div class="natural-date-input-helper">
          {props.description && <p id={`${id}-description`} class="natural-date-input-description">{props.description}</p>}
          <p id={`${id}-error`} class="natural-date-input-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
        </div>
        <p class="natural-date-input-status" role="status">{view.status}</p>
        <input type="hidden" class="natural-date-input-value" name={props.name} value={view.value} disabled={disabled} />
      </div>
    )
  }
}
