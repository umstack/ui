import '@umstack/core/css/slug-field'
import { createEffect, createMemo, createSignal, createUniqueId, omit, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { connectSlugField, SlugFieldState, syncSlugField } from '@umstack/core'
import type { I18nContextValue, InputVariant, SlugFieldOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import { onConnected } from './on-connected.js'

export type { SlugFieldLabels } from '@umstack/core'

type FieldOptions = Omit<SlugFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface SlugFieldProps
  extends FieldOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof FieldOptions> {
  variant?: InputVariant
  name?: string
  placeholder?: string
  onValueChange?: (value: string) => void
}

const text = (value: unknown) => typeof value === 'string' ? value : undefined

const fieldOptions = (props: SlugFieldProps, i18n: I18nContextValue): SlugFieldOptions => ({
  value: props.value,
  defaultValue: props.defaultValue,
  source: props.source,
  prefix: props.prefix,
  maxLength: props.maxLength,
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

export function SlugField(props: SlugFieldProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const rest = omit(
    props,
    'value', 'defaultValue', 'source', 'prefix', 'maxLength', 'labels', 'i18n', 'required', 'disabled', 'readOnly',
    'label', 'description', 'errorMessage', 'validationBehavior', 'aria-label', 'aria-labelledby',
    'aria-describedby', 'variant', 'name', 'placeholder', 'onValueChange', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-slug-field`
  const state = untrack(() => new SlugFieldState(id, fieldOptions(props, i18n())))
  const [version, setVersion] = createSignal(0)
  let root: HTMLDivElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(fieldOptions(props, i18n()))
    return state.view
  })

  createEffect(view, current => { if (root) syncSlugField(root, current) })
  onConnected(flushChanges => connectSlugField(root!, state, {
    onValueChange: value => props.onValueChange?.(value),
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
      class={['slug-field', props.class]}
      data-variant={props.variant ?? 'flat'}
      data-disabled={props.disabled ? 'true' : undefined}
      data-required={props.required ? 'true' : undefined}
      data-invalid={view().error ? 'true' : undefined}
    >
      <Show when={props.label}>
        <label for={`${id}-input`} class="slug-field-label">{props.label}</label>
      </Show>
      <div class="slug-field-box">
        <Show when={view().prefix}>
          <span id={`${id}-prefix`} class="slug-field-prefix">{view().prefix}</span>
        </Show>
        <input
          type="text"
          id={`${id}-input`}
          name={props.name}
          class="slug-field-input"
          autocomplete="off"
          spellcheck="false"
          value={view().value}
          placeholder={props.placeholder}
          disabled={props.disabled}
          readonly={props.readOnly}
          required={view().behavior === 'native' && props.required}
          aria-required={view().behavior === 'aria' && props.required ? 'true' : undefined}
          aria-label={view().inputLabel}
          aria-labelledby={props['aria-labelledby']}
          aria-describedby={view().describedBy}
          aria-invalid={view().error ? 'true' : undefined}
        />
        <Show when={view().canFollowAgain}>
          <button type="button" class="slug-field-follow" disabled={props.disabled}>{view().followLabel}</button>
        </Show>
      </div>
      <div class="slug-field-helper">
        <Show when={props.description}>
          <p id={`${id}-description`} class="slug-field-description">{props.description}</p>
        </Show>
        <p id={`${id}-error`} class="slug-field-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
      </div>
      <p class="slug-field-status" role="status">{view().status}</p>
    </div>
  )
}
