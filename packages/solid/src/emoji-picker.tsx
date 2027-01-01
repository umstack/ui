import { createEffect, createMemo, createSignal, createUniqueId, flush, onSettled, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { EmojiPickerController, EmojiPickerState } from '@umstack/core'
import type { EmojiPickerOptions, EmojiSkinTone, InputVariant, Radius, Size } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/emoji-picker'

export type { EmojiCategoryId, EmojiItem, EmojiPickerLabels, EmojiSkinTone } from '@umstack/core'

export interface EmojiPickerProps
  extends Omit<EmojiPickerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: InputVariant
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  name?: string
  onValueChange?: (value: string) => void
  onRecentChange?: (recent: string[]) => void
  onSkinToneChange?: (tone: EmojiSkinTone) => void
  class?: JSX.HTMLAttributes<HTMLDivElement>['class']
  ref?: (el: HTMLDivElement) => void
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
}

export function EmojiPicker(props: EmojiPickerProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-emoji-picker`
  const readOptions = (): EmojiPickerOptions => ({
    value: props.value,
    defaultValue: props.defaultValue,
    inline: props.inline,
    recent: props.recent,
    defaultRecent: props.defaultRecent,
    recentStorageKey: props.recentStorageKey,
    maxRecent: props.maxRecent,
    skinTone: props.skinTone,
    defaultSkinTone: props.defaultSkinTone,
    columns: props.columns,
    emojis: props.emojis,
    locale: props.locale,
    clearable: props.clearable,
    required: props.required,
    disabled: props.disabled,
    readOnly: props.readOnly,
    label: props.label,
    placeholder: props.placeholder,
    description: props.description,
    errorMessage: props.errorMessage,
    validationBehavior: props.validationBehavior,
    labels: props.labels,
    i18n: i18n(),
    ariaLabel: props['aria-label'],
    ariaLabelledby: props['aria-labelledby'],
    ariaDescribedby: props['aria-describedby'],
  })
  const state = untrack(() => new EmojiPickerState(id, readOptions()))
  const [version, setVersion] = createSignal(0)
  let root: HTMLDivElement | undefined
  let controller: EmojiPickerController | undefined

  const view = createMemo(() => {
    version()
    state.sync(readOptions())
    return state.view
  })

  createEffect(view, () => { controller?.sync() })
  // Solid forbids flush() inside effects, where the picker connects. It renders those changes by itself.
  let connecting = true
  onSettled(() => {
    const current = controller = new EmojiPickerController(root!, state, {
      onValueChange: value => props.onValueChange?.(value),
      onRecentChange: recent => props.onRecentChange?.(recent),
      onSkinToneChange: tone => props.onSkinToneChange?.(tone),
      render: () => {
        setVersion(v => v + 1)
        if (!connecting) flush()
      },
    })
    untrack(() => current.connect())
    connecting = false
    return () => {
      current.disconnect()
      controller = undefined
    }
  })

  return (
    <div
      ref={node => {
        root = node
        untrack(() => props.ref?.(node))
      }}
      class={['emoji-picker', props.class]}
      data-variant={props.variant ?? 'flat'}
      data-size={props.size ?? 'md'}
      data-radius={props.radius}
      data-full-width={props.fullWidth === false ? undefined : 'true'}
      data-disabled={props.disabled ? 'true' : undefined}
      data-required={props.required ? 'true' : undefined}
      data-invalid={view().error ? 'true' : undefined}
    >
      <Show when={props.label}>
        <label id={`${id}-label`} for={view().inline ? undefined : `${id}-trigger`} class="emoji-picker-label">{props.label}</label>
      </Show>
      <Show when={!view().inline}>
        <div class="emoji-picker-control">
          <button
            type="button"
            id={`${id}-trigger`}
            class="emoji-picker-trigger"
            role="combobox"
            disabled={props.disabled}
            data-empty={view().empty ? 'true' : undefined}
            aria-haspopup="dialog"
            aria-expanded={view().open ? 'true' : 'false'}
            aria-controls={`${id}-panel`}
            aria-label={view().triggerLabel}
            aria-labelledby={view().triggerLabelledby}
            aria-describedby={view().describedBy}
            aria-required={props.required ? 'true' : undefined}
            aria-readonly={props.readOnly ? 'true' : undefined}
            aria-invalid={view().error ? 'true' : undefined}
          >
            {view().displayText}
          </button>
          <Show when={view().showClear}>
            <button type="button" class="emoji-picker-clear" aria-label={view().labels.clear}>×</button>
          </Show>
        </div>
      </Show>
      <div
        id={`${id}-panel`}
        class="emoji-picker-panel"
        popover={view().inline ? undefined : 'manual'}
        role={view().inline ? 'group' : 'dialog'}
        aria-label={view().triggerLabel ?? view().labels.field}
        aria-labelledby={view().triggerLabelledby}
        aria-describedby={view().inline ? view().describedBy : undefined}
        hidden={!view().inline && !view().open}
      />
      <input
        type="text"
        class="emoji-picker-value"
        name={props.name}
        value={view().value}
        disabled={props.disabled}
        required={view().behavior === 'native' && props.required}
        tabindex={-1}
        aria-hidden="true"
        autocomplete="off"
      />
      <Show when={props.description}>
        <p id={`${id}-description`} class="emoji-picker-description">{props.description}</p>
      </Show>
      <p id={`${id}-error`} class="emoji-picker-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
      <p class="emoji-picker-status" role="status">{view().status}</p>
    </div>
  )
}
