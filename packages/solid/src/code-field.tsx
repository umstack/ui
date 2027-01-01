import { createEffect, createMemo, createSignal, createUniqueId, For, omit, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { CodeFieldState, connectCodeField, syncCodeField } from '@umstack/core'
import type { CodeFieldDiagnostic, CodeFieldLabels, CodeFieldOptions, I18nContextValue } from '@umstack/core'
import { useI18n } from './i18n.js'
import { onConnected } from './on-connected.js'
import '@umstack/core/css/code-field'

export type { CodeFieldDiagnostic, CodeFieldLabels }

type FieldOptions = Omit<CodeFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface CodeFieldProps
  extends FieldOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof FieldOptions> {
  name?: string
  onValueChange?: (value: string) => void
}

const text = (value: unknown) => typeof value === 'string' ? value : undefined

const fieldOptions = (props: CodeFieldProps, i18n: I18nContextValue): CodeFieldOptions => ({
  value: props.value,
  defaultValue: props.defaultValue,
  language: props.language,
  diagnostics: props.diagnostics,
  rows: props.rows,
  tabSize: props.tabSize,
  indentWithTab: props.indentWithTab,
  placeholder: props.placeholder,
  required: props.required,
  disabled: props.disabled,
  readOnly: props.readOnly,
  label: props.label,
  description: props.description,
  errorMessage: props.errorMessage,
  validationBehavior: props.validationBehavior,
  labels: props.labels,
  i18n,
  ariaLabel: text(props['aria-label']),
  ariaLabelledby: text(props['aria-labelledby']),
  ariaDescribedby: text(props['aria-describedby']),
})

export function CodeField(props: CodeFieldProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const rest = omit(
    props,
    'value', 'defaultValue', 'language', 'diagnostics', 'rows', 'tabSize', 'indentWithTab', 'placeholder',
    'required', 'disabled', 'readOnly', 'label', 'description', 'errorMessage', 'validationBehavior', 'labels', 'i18n',
    'name', 'onValueChange', 'aria-label', 'aria-labelledby', 'aria-describedby', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-code-field`
  const state = untrack(() => new CodeFieldState(id, fieldOptions(props, i18n())))
  const [version, setVersion] = createSignal(0)
  let root: HTMLDivElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(fieldOptions(props, i18n()))
    return state.view
  })

  createEffect(view, current => { if (root) syncCodeField(root, current, state) })
  onConnected(flushChanges => connectCodeField(root!, state, {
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
      class={['code-field', props.class]}
      data-disabled={view().disabled ? 'true' : undefined}
      data-required={view().required ? 'true' : undefined}
      data-invalid={view().invalid ? 'true' : undefined}
    >
      <Show when={props.label}>
        <label id={`${id}-label`} for={`${id}-textarea`} class="code-field-label">{props.label}</label>
      </Show>
      <div class="code-field-frame">
        <div class="code-field-body">
          <div class="code-field-gutter" aria-hidden="true">
            <span class="code-field-gutter-size">{view().lineCount}</span>
            <div class="code-field-gutter-content">
              <div class="code-field-markers" />
              <div class="code-field-lines">{view().lineNumbers}</div>
            </div>
          </div>
          <textarea
            id={`${id}-textarea`}
            class="code-field-textarea"
            name={props.name}
            rows={view().rows}
            placeholder={view().placeholder}
            spellcheck="false"
            autocomplete="off"
            autocapitalize="off"
            dir="ltr"
            disabled={view().disabled}
            readonly={view().readOnly}
            required={view().behavior === 'native' && view().required}
            aria-label={view().textareaLabel}
            aria-labelledby={view().textareaLabelledby}
            aria-describedby={view().describedBy}
            aria-required={view().behavior === 'aria' && view().required ? 'true' : undefined}
            aria-invalid={view().invalid ? 'true' : undefined}
          >{state.initialValue}</textarea>
        </div>
        <div class="code-field-bar">
          <div class="code-field-meta">
            <Show when={view().language}>
              <span class="code-field-language">{view().language}</span>
            </Show>
            <span id={`${id}-summary`} class="code-field-summary">{view().diagnosticSummary}</span>
          </div>
          <span class="code-field-cursor">{view().cursorText}</span>
        </div>
        <ul id={`${id}-diagnostics`} class="code-field-diagnostics" aria-label={view().labels.diagnostics} hidden={view().diagnostics.length === 0}>
          <For each={view().diagnostics}>
            {diag => (
              <li>
                <button
                  type="button"
                  class="code-field-diagnostic-button"
                  data-severity={diag.severity}
                  data-code-diagnostic={diag.index}
                  aria-label={diag.buttonLabel}
                >
                  <span class="code-field-diagnostic-badge">{diag.severityText}</span>
                  <span class="code-field-diagnostic-pos">{diag.line}:{diag.column}</span>
                  <span class="code-field-diagnostic-message">{diag.message}</span>
                </button>
              </li>
            )}
          </For>
        </ul>
        <p class="code-field-diagnostics-more" hidden={!view().moreDiagnostics}>{view().moreDiagnostics}</p>
      </div>
      <div class="code-field-helper">
        <Show when={props.description}>
          <p id={`${id}-description`} class="code-field-description">{props.description}</p>
        </Show>
        <p id={`${id}-error`} class="code-field-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
      </div>
      <p class="code-field-status" role="status">{view().status}</p>
    </div>
  )
}
