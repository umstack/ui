import '@umstack/core/css/tag-input'
import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, connectTagInput, syncTagInput, TagInputState, xIcon } from '@umstack/core'
import type {
  I18nContextValue,
  AccessibilityProps,
  InputVariant,
  Radius,
  SemanticColor,
  Size,
  TagInputOptions,
  TagInputRejection,
} from '@umstack/core'
import { useI18n } from './i18n.js'

export type { TagInputLabels, TagInputRejection, TagInputType } from '@umstack/core'

export interface TagInputProps
  extends AccessibilityProps, Omit<TagInputOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: InputVariant
  color?: SemanticColor
  size?: Size
  radius?: Radius
  name?: string
  placeholder?: string
  onValueChange?: (value: string[]) => void
  onReject?: (rejected: TagInputRejection[]) => void
  class?: string
  mix?: MixValue<HTMLDivElement>
}

const fieldOptions = (props: TagInputProps, contextI18n: I18nContextValue): TagInputOptions => ({
  ...props,
  i18n: props.i18n ?? contextI18n,
  ariaLabel: props['aria-label'],
  ariaLabelledby: props['aria-labelledby'],
  ariaDescribedby: props['aria-describedby'],
})

export function TagInput(handle: Handle<TagInputProps>) {
  const contextI18n = useI18n(handle)
  const id = `${handle.id}-tag-input`
  const state = new TagInputState(id, fieldOptions(handle.props, contextI18n()))
  let root: HTMLDivElement | undefined
  const bind = ref((node: HTMLDivElement, signal) => {
    root = node
    const disconnect = connectTagInput(node, state, {
      name: () => handle.props.name,
      disabled: () => !!handle.props.disabled,
      onValueChange: value => handle.props.onValueChange?.(value),
      onReject: rejected => handle.props.onReject?.(rejected),
      render: () => { void handle.update() },
    })
    signal.addEventListener('abort', () => {
      disconnect()
      root = undefined
    }, { once: true })
  })

  return () => {
    const props = handle.props
    const { variant = 'flat', color = 'default', size = 'md', radius, disabled, readOnly } = props
    state.sync(fieldOptions(props, contextI18n()))
    const view = state.view
    handle.queueTask(() => { if (root) syncTagInput(root, view, props.name, !!disabled) })
    return (
      <div
        class={cls('tag-input', props.class)}
        data-variant={variant}
        data-color={color}
        data-size={size}
        data-radius={radius}
        data-disabled={disabled ? 'true' : undefined}
        data-readonly={readOnly ? 'true' : undefined}
        data-required={props.required ? 'true' : undefined}
        data-invalid={view.error ? 'true' : undefined}
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}
      >
        {props.label && <label for={`${id}-input`} class="tag-input-label">{props.label}</label>}
        <div class="tag-input-box">
          <ul class="tag-input-list" aria-label={view.listLabel}>
            {view.tags.map(tag => (
              <li key={`${tag.index}-${tag.value}`} class="tag-input-tag">
                <span class="tag-input-tag-text">{tag.value}</span>
                {!readOnly && (
                  <button
                    type="button"
                    class="tag-input-remove"
                    data-tag-index={tag.index}
                    aria-label={tag.removeLabel}
                    disabled={disabled}
                  >
                    <svg class="tag-input-remove-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d={xIcon} />
                    </svg>
                  </button>
                )}
              </li>
            ))}
          </ul>
          <input
            type="text"
            id={`${id}-input`}
            class="tag-input-input"
            autoComplete="off"
            defaultValue={view.draft}
            placeholder={props.placeholder}
            disabled={disabled}
            readOnly={readOnly}
            required={view.behavior === 'native' && props.required && view.values.length === 0}
            aria-required={view.behavior === 'aria' && props.required ? 'true' : undefined}
            aria-label={view.inputLabel}
            aria-labelledby={props['aria-labelledby']}
            aria-describedby={view.describedBy}
            aria-invalid={view.error ? 'true' : undefined}
          />
        </div>
        <div class="tag-input-helper">
          {props.description && <p id={`${id}-description`} class="tag-input-description">{props.description}</p>}
          <p id={`${id}-error`} class="tag-input-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
        </div>
        <p class="tag-input-status" role="status">{view.status}</p>
        <span class="tag-input-values" hidden />
      </div>
    )
  }
}
