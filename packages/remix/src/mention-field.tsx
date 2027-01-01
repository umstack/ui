import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, connectMentionField, MentionFieldState, syncMentionField } from '@umstack/core'
import type {
  I18nContextValue,
  AccessibilityProps,
  InputVariant,
  MentionFieldOptions,
  MentionItem,
  MentionMatch,
  Radius,
  Size,
} from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/mention-field'

export type { MentionFieldLabels, MentionItem, MentionMatch } from '@umstack/core'

export interface MentionFieldProps
  extends AccessibilityProps, Omit<MentionFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: InputVariant
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  name?: string
  mentionsName?: string
  onValueChange?: (value: string, mentions: MentionMatch[]) => void
  onSelect?: (item: MentionItem) => void
  class?: string
  mix?: MixValue<HTMLDivElement>
}

const toOptions = (props: MentionFieldProps, contextI18n: I18nContextValue): MentionFieldOptions => ({
  ...props,
  i18n: props.i18n ?? contextI18n,
  ariaLabel: props['aria-label'],
  ariaLabelledby: props['aria-labelledby'],
  ariaDescribedby: props['aria-describedby'],
})

export function MentionField(handle: Handle<MentionFieldProps>) {
  const contextI18n = useI18n(handle)
  const id = `${handle.id}-mention-field`
  const state = new MentionFieldState(id, toOptions(handle.props, contextI18n()))
  let root: HTMLDivElement | undefined

  const bind = ref((node: HTMLDivElement, signal: AbortSignal) => {
    root = node
    const disconnect = connectMentionField(node, state, {
      onValueChange: (value, mentions) => handle.props.onValueChange?.(value, mentions),
      onSelect: item => handle.props.onSelect?.(item),
      render: () => { void handle.update() },
    })
    signal.addEventListener('abort', () => {
      disconnect()
      root = undefined
    }, { once: true })
  })

  return () => {
    const props = handle.props
    const { variant = 'flat', size = 'md', radius, fullWidth = true } = props
    state.sync(toOptions(props, contextI18n()))
    const view = state.view
    handle.queueTask(() => { if (root) syncMentionField(root, state) })

    return (
      <div
        class={cls('mention-field', props.class)}
        data-variant={variant}
        data-size={size}
        data-radius={radius}
        data-full-width={fullWidth ? 'true' : undefined}
        data-disabled={props.disabled ? 'true' : undefined}
        data-required={props.required ? 'true' : undefined}
        data-invalid={view.error ? 'true' : undefined}
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}
      >
        {props.label && <label id={`${id}-label`} for={`${id}-input`} class="mention-field-label">{props.label}</label>}
        <div class="mention-field-control">
          <textarea
            id={`${id}-input`}
            class="mention-field-input"
            name={props.name}
            rows={view.rows}
            defaultValue={view.value}
            placeholder={props.placeholder}
            disabled={props.disabled}
            readOnly={props.readOnly}
            required={view.behavior === 'native' && props.required}
            role={'combobox' as 'textbox'}
            aria-autocomplete="list"
            aria-haspopup="listbox"
            aria-expanded={view.expanded ? 'true' : 'false'}
            aria-controls={`${id}-list`}
            aria-activedescendant={view.activeId}
            aria-label={view.inputLabel}
            aria-labelledby={view.inputLabelledby}
            aria-describedby={view.describedBy}
            aria-invalid={view.error ? 'true' : undefined}
            aria-required={view.behavior === 'aria' && props.required ? 'true' : undefined}
          />
        </div>
        <div id={`${id}-popup`} class="mention-field-popup" popover="manual" hidden={!view.open}>
          <div id={`${id}-list`} class="mention-field-list" role="listbox" aria-label={view.labels.suggestions} hidden={!view.expanded}>
            {view.entries.map(entry => (
              <div
                key={entry.value}
                id={entry.id}
                class="mention-field-option"
                role="option"
                aria-selected={entry.active ? 'true' : 'false'}
                aria-disabled={entry.disabled ? 'true' : undefined}
                data-value={entry.value}
                data-active={entry.active ? 'true' : undefined}
              >
                <span class="mention-field-option-main">
                  <span class="mention-field-option-label">{entry.label}</span>
                  {entry.description && <span class="mention-field-option-description">{entry.description}</span>}
                </span>
                <span class="mention-field-option-handle" dir="ltr">{entry.handleText}</span>
              </div>
            ))}
          </div>
          <p class="mention-field-empty" hidden={!view.message}>{view.message}</p>
        </div>
        <input type="hidden" class="mention-field-mentions" name={props.mentionsName} defaultValue={view.mentionsJson} disabled={props.disabled} />
        {props.description && <p id={`${id}-description`} class="mention-field-description">{props.description}</p>}
        <p id={`${id}-error`} class="mention-field-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
        <p class="mention-field-status" role="status">{view.status}</p>
      </div>
    )
  }
}
