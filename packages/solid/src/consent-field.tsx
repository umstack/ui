import '@umstack/core/css/consent-field'
import { createEffect, createMemo, createSignal, createUniqueId, omit, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { connectConsentField, ConsentFieldState, syncConsentField } from '@umstack/core'
import type { ConsentFieldOptions, ConsentRecord, I18nContextValue } from '@umstack/core'
import { useI18n } from './i18n.js'
import { onConnected } from './on-connected.js'

export type { ConsentFieldLabels, ConsentRecord } from '@umstack/core'

type FieldOptions = Omit<ConsentFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface ConsentFieldProps
  extends FieldOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof FieldOptions> {
  onConsentChange?: (record: ConsentRecord) => void
}

const text = (value: unknown) => typeof value === 'string' ? value : undefined

const fieldOptions = (props: ConsentFieldProps, i18n: I18nContextValue): ConsentFieldOptions => ({
  text: props.text,
  version: props.version,
  name: props.name,
  versionName: props.versionName,
  hashName: props.hashName,
  value: props.value,
  required: props.required,
  disabled: props.disabled,
  readOnly: props.readOnly,
  labels: props.labels,
  i18n,
  description: props.description,
  errorMessage: props.errorMessage,
  validationBehavior: props.validationBehavior,
  ariaLabel: text(props['aria-label']),
  ariaLabelledby: text(props['aria-labelledby']),
  ariaDescribedby: text(props['aria-describedby']),
})

export function ConsentField(props: ConsentFieldProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const rest = omit(
    props,
    'text', 'version', 'name', 'versionName', 'hashName', 'value', 'required', 'disabled', 'readOnly', 'labels', 'i18n',
    'description', 'errorMessage', 'validationBehavior', 'aria-label', 'aria-labelledby', 'aria-describedby',
    'onConsentChange', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-consent-field`
  const state = untrack(() => new ConsentFieldState(id, fieldOptions(props, i18n())))
  const [version, setVersion] = createSignal(0)
  let root: HTMLDivElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(fieldOptions(props, i18n()))
    return state.view
  })

  createEffect(view, current => { if (root) syncConsentField(root, current) })
  onConnected(flushChanges => connectConsentField(root!, state, {
    onConsentChange: record => props.onConsentChange?.(record),
    render: () => {
      setVersion(v => v + 1)
      flushChanges()
    },
  }))

  const submitMeta = () => view().agreed && !props.disabled

  return (
    <div
      {...rest}
      ref={node => {
        root = node
        untrack(() => { if (typeof props.ref === 'function') props.ref(node) })
      }}
      class={['consent-field', props.class]}
      data-disabled={props.disabled ? 'true' : undefined}
      data-readonly={props.readOnly ? 'true' : undefined}
      data-invalid={view().error ? 'true' : undefined}
    >
      <label for={`${id}-input`} class="consent-field-row">
        <input
          id={`${id}-input`}
          type="checkbox"
          name={view().checkboxName}
          value={view().checkboxValue}
          class="consent-field-input"
          checked={view().agreed}
          disabled={props.disabled}
          required={view().behavior === 'native' && view().required}
          aria-required={view().behavior === 'aria' && view().required ? 'true' : undefined}
          aria-label={view().inputLabel}
          aria-labelledby={view().labelledBy}
          aria-describedby={view().describedBy}
          aria-invalid={view().error ? 'true' : undefined}
        />
        <span class="consent-field-body">
          <span id={`${id}-text`} class="consent-field-text">{view().text}</span>
          <span id={`${id}-meta`} class="consent-field-meta">{view().versionLabel} · SHA-256: {view().hash.slice(0, 12)}…</span>
        </span>
      </label>
      <Show when={props.description}>
        <p id={`${id}-description`} class="consent-field-description">{props.description}</p>
      </Show>
      <p id={`${id}-error`} class="consent-field-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
      <p class="consent-field-status" role="status">{view().status}</p>
      <input type="hidden" class="consent-field-version" name={view().versionName} value={view().version} disabled={!submitMeta()} />
      <input type="hidden" class="consent-field-hash" name={view().hashName} value={view().hash} disabled={!submitMeta()} />
    </div>
  )
}
