import '@umstack/core/css/tag-input'
import { createEffect, createMemo, createSignal, createUniqueId, For, omit, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { connectTagInput, syncTagInput, TagInputState, xIcon } from '@umstack/core'
import type {
  I18nContextValue,
  InputVariant,
  Radius,
  SemanticColor,
  Size,
  TagInputOptions,
  TagInputRejection,
} from '@umstack/core'
import { useI18n } from './i18n.js'
import { onConnected } from './on-connected.js'

export type { TagInputLabels, TagInputRejection, TagInputType } from '@umstack/core'

type FieldOptions = Omit<TagInputOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface TagInputProps extends FieldOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, 'color' | 'children' | 'role' | keyof FieldOptions> {
  variant?: InputVariant
  color?: SemanticColor
  size?: Size
  radius?: Radius
  name?: string
  placeholder?: string
  onValueChange?: (value: string[]) => void
  onReject?: (rejected: TagInputRejection[]) => void
}

const text = (value: unknown) => typeof value === 'string' ? value : undefined

const fieldOptions = (props: TagInputProps, i18n: I18nContextValue): TagInputOptions => ({
  value: props.value,
  defaultValue: props.defaultValue,
  type: props.type,
  validate: props.validate,
  normalize: props.normalize,
  separators: props.separators,
  caseSensitive: props.caseSensitive,
  maxTags: props.maxTags,
  addOnBlur: props.addOnBlur,
  labels: props.labels,
  i18n,
  required: props.required,
  disabled: props.disabled,
  readOnly: props.readOnly,
  label: props.label,
  description: props.description,
  errorMessage: props.errorMessage,
  validationBehavior: props.validationBehavior,
  ariaLabel: text(props['aria-label']),
  ariaLabelledby: text(props['aria-labelledby']),
  ariaDescribedby: text(props['aria-describedby']),
})

export function TagInput(props: TagInputProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const rest = omit(
    props,
    'value', 'defaultValue', 'type', 'validate', 'normalize', 'separators', 'caseSensitive', 'maxTags', 'addOnBlur',
    'labels', 'i18n', 'required', 'disabled', 'readOnly', 'label', 'description', 'errorMessage', 'validationBehavior',
    'aria-label', 'aria-labelledby', 'aria-describedby', 'variant', 'color', 'size', 'radius', 'name', 'placeholder',
    'onValueChange', 'onReject', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-tag-input`
  const state = untrack(() => new TagInputState(id, fieldOptions(props, i18n())))
  const [version, setVersion] = createSignal(0)
  let root: HTMLDivElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(fieldOptions(props, i18n()))
    return state.view
  })

  createEffect(
    () => [view(), props.name, props.disabled] as const,
    ([current, name, disabled]) => { if (root) syncTagInput(root, current, name, !!disabled) },
  )
  onConnected(flushChanges => connectTagInput(root!, state, {
    name: () => props.name,
    disabled: () => !!props.disabled,
    onValueChange: value => props.onValueChange?.(value),
    onReject: rejected => props.onReject?.(rejected),
    render: () => {
      setVersion(v => v + 1)
      flushChanges()
    },
  }))

  return (
    <div
      {...rest}
      ref={node => {
        root = node
        untrack(() => { if (typeof props.ref === 'function') props.ref(node) })
      }}
      class={['tag-input', props.class]}
      data-variant={props.variant ?? 'flat'}
      data-color={props.color ?? 'default'}
      data-size={props.size ?? 'md'}
      data-radius={props.radius}
      data-disabled={props.disabled ? 'true' : undefined}
      data-readonly={props.readOnly ? 'true' : undefined}
      data-required={props.required ? 'true' : undefined}
      data-invalid={view().error ? 'true' : undefined}
    >
      <Show when={props.label}>
        <label for={`${id}-input`} class="tag-input-label">{props.label}</label>
      </Show>
      <div class="tag-input-box">
        <ul class="tag-input-list" aria-label={view().listLabel}>
          <For each={view().tags} keyed={false}>
            {tag => (
              <li class="tag-input-tag">
                <span class="tag-input-tag-text">{tag().value}</span>
                <Show when={!props.readOnly}>
                  <button
                    type="button"
                    class="tag-input-remove"
                    data-tag-index={tag().index}
                    aria-label={tag().removeLabel}
                    disabled={props.disabled}
                  >
                    <svg class="tag-input-remove-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d={xIcon} />
                    </svg>
                  </button>
                </Show>
              </li>
            )}
          </For>
        </ul>
        <input
          type="text"
          id={`${id}-input`}
          class="tag-input-input"
          autocomplete="off"
          value={view().draft}
          placeholder={props.placeholder}
          disabled={props.disabled}
          readonly={props.readOnly}
          required={view().behavior === 'native' && props.required && view().values.length === 0}
          aria-required={view().behavior === 'aria' && props.required ? 'true' : undefined}
          aria-label={view().inputLabel}
          aria-labelledby={props['aria-labelledby']}
          aria-describedby={view().describedBy}
          aria-invalid={view().error ? 'true' : undefined}
        />
      </div>
      <div class="tag-input-helper">
        <Show when={props.description}>
          <p id={`${id}-description`} class="tag-input-description">{props.description}</p>
        </Show>
        <p id={`${id}-error`} class="tag-input-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
      </div>
      <p class="tag-input-status" role="status">{view().status}</p>
      <span class="tag-input-values" hidden />
    </div>
  )
}
