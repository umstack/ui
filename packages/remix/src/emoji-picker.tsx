import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, EmojiPickerController, EmojiPickerState } from '@umstack/core'
import type {
  I18nContextValue,
  AccessibilityProps,
  EmojiPickerOptions,
  EmojiSkinTone,
  InputVariant,
  Radius,
  Size,
} from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/emoji-picker'

export type { EmojiCategoryId, EmojiItem, EmojiPickerLabels, EmojiSkinTone } from '@umstack/core'

export interface EmojiPickerProps
  extends AccessibilityProps, Omit<EmojiPickerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: InputVariant
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  name?: string
  onValueChange?: (value: string) => void
  onRecentChange?: (recent: string[]) => void
  onSkinToneChange?: (tone: EmojiSkinTone) => void
  class?: string
  mix?: MixValue<HTMLDivElement>
}

const toOptions = (props: EmojiPickerProps, contextI18n: I18nContextValue): EmojiPickerOptions => ({
  ...props,
  i18n: props.i18n ?? contextI18n,
  ariaLabel: props['aria-label'],
  ariaLabelledby: props['aria-labelledby'],
  ariaDescribedby: props['aria-describedby'],
})

export function EmojiPicker(handle: Handle<EmojiPickerProps>) {
  const contextI18n = useI18n(handle)
  const id = `${handle.id}-emoji-picker`
  const state = new EmojiPickerState(id, toOptions(handle.props, contextI18n()))
  let controller: EmojiPickerController | undefined

  const bind = ref((node: HTMLDivElement, signal: AbortSignal) => {
    const current = controller = new EmojiPickerController(node, state, {
      onValueChange: value => handle.props.onValueChange?.(value),
      onRecentChange: recent => handle.props.onRecentChange?.(recent),
      onSkinToneChange: tone => handle.props.onSkinToneChange?.(tone),
      render: () => { void handle.update() },
    })
    current.connect()
    signal.addEventListener('abort', () => {
      current.disconnect()
      controller = undefined
    }, { once: true })
  })

  return () => {
    const props = handle.props
    const { variant = 'flat', size = 'md', radius, fullWidth = true } = props
    state.sync(toOptions(props, contextI18n()))
    const view = state.view
    handle.queueTask(() => controller?.sync())

    return (
      <div
        class={cls('emoji-picker', props.class)}
        data-variant={variant}
        data-size={size}
        data-radius={radius}
        data-full-width={fullWidth ? 'true' : undefined}
        data-disabled={props.disabled ? 'true' : undefined}
        data-required={props.required ? 'true' : undefined}
        data-invalid={view.error ? 'true' : undefined}
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}
      >
        {props.label && <label id={`${id}-label`} for={view.inline ? undefined : `${id}-trigger`} class="emoji-picker-label">{props.label}</label>}
        {!view.inline && (
          <div class="emoji-picker-control">
            <button
              type="button"
              id={`${id}-trigger`}
              class="emoji-picker-trigger"
              role="combobox"
              disabled={props.disabled}
              data-empty={view.empty ? 'true' : undefined}
              aria-haspopup="dialog"
              aria-expanded={view.open ? 'true' : 'false'}
              aria-controls={`${id}-panel`}
              aria-label={view.triggerLabel}
              aria-labelledby={view.triggerLabelledby}
              aria-describedby={view.describedBy}
              aria-required={props.required ? 'true' : undefined}
              aria-readonly={props.readOnly ? 'true' : undefined}
              aria-invalid={view.error ? 'true' : undefined}
            >
              {view.displayText}
            </button>
            {view.showClear && (
              <button type="button" class="emoji-picker-clear" aria-label={view.labels.clear}>×</button>
            )}
          </div>
        )}
        <div
          id={`${id}-panel`}
          class="emoji-picker-panel"
          popover={view.inline ? undefined : 'manual'}
          role={view.inline ? 'group' : 'dialog'}
          aria-label={view.triggerLabel ?? view.labels.field}
          aria-labelledby={view.triggerLabelledby}
          aria-describedby={view.inline ? view.describedBy : undefined}
          hidden={!view.inline && !view.open}
        />
        <input
          type="text"
          class="emoji-picker-value"
          name={props.name}
          defaultValue={view.value}
          disabled={props.disabled}
          required={view.behavior === 'native' && props.required}
          tabIndex={-1}
          aria-hidden="true"
          autoComplete="off"
        />
        {props.description && <p id={`${id}-description`} class="emoji-picker-description">{props.description}</p>}
        <p id={`${id}-error`} class="emoji-picker-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
        <p class="emoji-picker-status" role="status">{view.status}</p>
      </div>
    )
  }
}
