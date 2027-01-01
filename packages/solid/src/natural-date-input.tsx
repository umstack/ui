import { createEffect, createMemo, createSignal, createUniqueId, omit, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { connectNaturalDateInput, NaturalDateInputState, syncNaturalDateInput, xIcon } from '@umstack/core'
import type { InputVariant, NaturalDateInputOptions, Radius, SemanticColor, Size } from '@umstack/core'
import { useI18n } from './i18n.js'
import { onConnected } from './on-connected.js'
import '@umstack/core/css/natural-date-input'

export type { NaturalDateInputLabels } from '@umstack/core'

type FieldOptions = Omit<NaturalDateInputOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface NaturalDateInputProps
  extends FieldOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, 'color' | 'children' | 'role' | keyof FieldOptions> {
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
}

const text = (value: unknown) => typeof value === 'string' ? value : undefined

const fieldOptions = (props: NaturalDateInputProps, contextI18n: ReturnType<typeof useI18n>): NaturalDateInputOptions => {
  const resolvedI18n = props.i18n ?? contextI18n()
  return {
    value: props.value,
    defaultValue: props.defaultValue,
    locale: props.locale ?? resolvedI18n.locale,
    i18n: resolvedI18n,
    referenceDate: props.referenceDate,
    preferFuture: props.preferFuture,
    min: props.min,
    max: props.max,
    unavailableDates: props.unavailableDates,
    isDateUnavailable: props.isDateUnavailable,
    clearable: props.clearable,
    labels: props.labels,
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
  }
}

export function NaturalDateInput(props: NaturalDateInputProps) {
  const contextI18n = useI18n()
  const rest = omit(
    props,
    'value', 'defaultValue', 'locale', 'i18n', 'referenceDate', 'preferFuture', 'min', 'max', 'unavailableDates',
    'isDateUnavailable', 'clearable', 'labels', 'required', 'disabled', 'readOnly', 'label', 'description',
    'errorMessage', 'validationBehavior', 'aria-label', 'aria-labelledby', 'aria-describedby', 'variant',
    'color', 'size', 'radius', 'fullWidth', 'name', 'placeholder', 'onValueChange', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-natural-date-input`
  const state = untrack(() => new NaturalDateInputState(id, fieldOptions(props, contextI18n)))
  const [version, setVersion] = createSignal(0)
  let root: HTMLDivElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(fieldOptions(props, contextI18n))
    return state.view
  })

  createEffect(view, current => { if (root) syncNaturalDateInput(root, current) })
  onConnected(flushChanges => connectNaturalDateInput(root!, state, {
    onValueChange: value => props.onValueChange?.(value),
    render: () => {
      setVersion(value => value + 1)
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
      class={['natural-date-input', props.class]}
      data-variant={props.variant ?? 'flat'}
      data-color={props.color ?? 'default'}
      data-size={props.size ?? 'md'}
      data-radius={props.radius}
      data-full-width={props.fullWidth ?? true ? 'true' : undefined}
      data-disabled={props.disabled ? 'true' : undefined}
      data-required={props.required ? 'true' : undefined}
      data-invalid={view().error ? 'true' : undefined}
    >
      <Show when={props.label}>
        <label for={`${id}-input`} class="natural-date-input-label">{props.label}</label>
      </Show>
      <div class="natural-date-input-frame">
        <input
          type="text"
          id={`${id}-input`}
          class="natural-date-input-field"
          autocomplete="off"
          value={view().text}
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
        <Show when={view().showClear}>
          <button
            type="button"
            class="natural-date-input-clear"
            data-natural-date-clear="true"
            aria-label={view().clearLabel}
            disabled={view().locked}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d={xIcon} />
            </svg>
          </button>
        </Show>
      </div>
      <Show when={view().pending}>
        {pending => (
          <div
            id={`${id}-preview`}
            class="natural-date-input-preview"
            data-invalid={pending().canAccept ? undefined : 'true'}
          >
            <div class="natural-date-input-preview-body">
              <span class="natural-date-input-preview-text">{pending().label}</span>
              <span class="natural-date-input-preview-meta">
                <code class="natural-date-input-preview-iso">{pending().iso}</code>
                <span class="natural-date-input-preview-hint">{pending().problem || view().hint}</span>
              </span>
            </div>
            <button
              type="button"
              class="natural-date-input-accept"
              data-natural-date-accept="true"
              disabled={!pending().canAccept}
            >
              {view().acceptLabel}
            </button>
          </div>
        )}
      </Show>
      <div class="natural-date-input-helper">
        <Show when={props.description}>
          <p id={`${id}-description`} class="natural-date-input-description">{props.description}</p>
        </Show>
        <p id={`${id}-error`} class="natural-date-input-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
      </div>
      <p class="natural-date-input-status" role="status">{view().status}</p>
      <input type="hidden" class="natural-date-input-value" name={props.name} value={view().value} disabled={props.disabled} />
    </div>
  )
}
