import { createEffect, createMemo, createSignal, createUniqueId, flush, For, onSettled, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { connectMentionField, MentionFieldState, syncMentionField } from '@umstack/core'
import type {
  InputVariant,
  MentionEntry,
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
  extends Omit<MentionFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: InputVariant
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  name?: string
  mentionsName?: string
  onValueChange?: (value: string, mentions: MentionMatch[]) => void
  onSelect?: (item: MentionItem) => void
  class?: JSX.HTMLAttributes<HTMLDivElement>['class']
  ref?: (el: HTMLDivElement) => void
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
}

export function MentionField(props: MentionFieldProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-mention-field`
  const readOptions = (): MentionFieldOptions => ({
    value: props.value,
    defaultValue: props.defaultValue,
    items: props.items,
    loadItems: props.loadItems,
    trigger: props.trigger,
    triggers: props.triggers,
    maxSuggestions: props.maxSuggestions,
    allowSpaces: props.allowSpaces,
    rows: props.rows,
    locale: props.locale,
    placeholder: props.placeholder,
    required: props.required,
    disabled: props.disabled,
    readOnly: props.readOnly,
    label: props.label,
    description: props.description,
    errorMessage: props.errorMessage,
    validationBehavior: props.validationBehavior,
    labels: props.labels,
    i18n: i18n(),
    ariaLabel: props['aria-label'],
    ariaLabelledby: props['aria-labelledby'],
    ariaDescribedby: props['aria-describedby'],
  })
  const state = untrack(() => new MentionFieldState(id, readOptions()))
  const [version, setVersion] = createSignal(0)
  let root: HTMLDivElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(readOptions())
    return state.view
  })
  const values = createMemo(() => view().entries.map(entry => entry.value))
  const entryMap = createMemo(() => new Map(view().entries.map(entry => [entry.value, entry])))

  createEffect(view, () => { if (root) syncMentionField(root, state) })
  // Solid forbids flush() inside effects, where the field connects. It renders those changes by itself.
  let connecting = true
  onSettled(() => {
    const disconnect = connectMentionField(root!, state, {
      onValueChange: (value, mentions) => props.onValueChange?.(value, mentions),
      onSelect: item => props.onSelect?.(item),
      render: () => {
        setVersion(v => v + 1)
        if (!connecting) flush()
      },
    })
    connecting = false
    return disconnect
  })

  return (
    <div
      ref={node => {
        root = node
        untrack(() => props.ref?.(node))
      }}
      class={['mention-field', props.class]}
      data-variant={props.variant ?? 'flat'}
      data-size={props.size ?? 'md'}
      data-radius={props.radius}
      data-full-width={props.fullWidth === false ? undefined : 'true'}
      data-disabled={props.disabled ? 'true' : undefined}
      data-required={props.required ? 'true' : undefined}
      data-invalid={view().error ? 'true' : undefined}
    >
      <Show when={props.label}>
        <label id={`${id}-label`} for={`${id}-input`} class="mention-field-label">{props.label}</label>
      </Show>
      <div class="mention-field-control">
        <textarea
          id={`${id}-input`}
          class="mention-field-input"
          name={props.name}
          rows={view().rows}
          value={view().value}
          placeholder={props.placeholder}
          disabled={props.disabled}
          readonly={props.readOnly}
          required={view().behavior === 'native' && props.required}
          role="combobox"
          aria-autocomplete="list"
          aria-haspopup="listbox"
          aria-expanded={view().expanded ? 'true' : 'false'}
          aria-controls={`${id}-list`}
          aria-activedescendant={view().activeId}
          aria-label={view().inputLabel}
          aria-labelledby={view().inputLabelledby}
          aria-describedby={view().describedBy}
          aria-invalid={view().error ? 'true' : undefined}
          aria-required={view().behavior === 'aria' && props.required ? 'true' : undefined}
        />
      </div>
      <div id={`${id}-popup`} class="mention-field-popup" popover="manual" hidden={!view().open}>
        <div id={`${id}-list`} class="mention-field-list" role="listbox" aria-label={view().labels.suggestions} hidden={!view().expanded}>
          <For each={values()}>{val => {
            const entry = createMemo<MentionEntry>(previous => entryMap().get(val) ?? previous!)
            return (
              <div
                id={entry().id}
                class="mention-field-option"
                role="option"
                aria-selected={entry().active ? 'true' : 'false'}
                aria-disabled={entry().disabled ? 'true' : undefined}
                data-value={val}
                data-active={entry().active ? 'true' : undefined}
              >
                <span class="mention-field-option-main">
                  <span class="mention-field-option-label">{entry().label}</span>
                  <Show when={entry().description}>
                    <span class="mention-field-option-description">{entry().description}</span>
                  </Show>
                </span>
                <span class="mention-field-option-handle" dir="ltr">{entry().handleText}</span>
              </div>
            )
          }}</For>
        </div>
        <p class="mention-field-empty" hidden={!view().message}>{view().message}</p>
      </div>
      <input type="hidden" class="mention-field-mentions" name={props.mentionsName} value={view().mentionsJson} disabled={props.disabled} />
      <Show when={props.description}>
        <p id={`${id}-description`} class="mention-field-description">{props.description}</p>
      </Show>
      <p id={`${id}-error`} class="mention-field-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
      <p class="mention-field-status" role="status">{view().status}</p>
    </div>
  )
}
