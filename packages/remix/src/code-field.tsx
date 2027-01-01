import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, CodeFieldState, connectCodeField, syncCodeField } from '@umstack/core'
import type { AccessibilityProps, CodeFieldDiagnostic, CodeFieldLabels, CodeFieldOptions, I18nContextValue } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/code-field'

export type { CodeFieldDiagnostic, CodeFieldLabels }

export interface CodeFieldProps
  extends AccessibilityProps, Omit<CodeFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  onValueChange?: (value: string) => void
  class?: string
  mix?: MixValue<HTMLDivElement>
}

const fieldOptions = (props: CodeFieldProps, contextI18n: I18nContextValue): CodeFieldOptions => ({
  ...props,
  i18n: props.i18n ?? contextI18n,
  ariaLabel: props['aria-label'],
  ariaLabelledby: props['aria-labelledby'],
  ariaDescribedby: props['aria-describedby'],
})

export function CodeField(handle: Handle<CodeFieldProps>) {
  const contextI18n = useI18n(handle)
  const id = `${handle.id}-code-field`
  const state = new CodeFieldState(id, fieldOptions(handle.props, contextI18n()))
  let root: HTMLDivElement | undefined

  const bind = ref((node: HTMLDivElement, signal) => {
    root = node
    const disconnect = connectCodeField(node, state, {
      onValueChange: value => handle.props.onValueChange?.(value),
      render: () => { void handle.update() },
    })
    signal.addEventListener('abort', () => {
      disconnect()
      root = undefined
    }, { once: true })
  })

  return () => {
    const props = handle.props
    state.sync(fieldOptions(props, contextI18n()))
    const view = state.view
    handle.queueTask(() => { if (root) syncCodeField(root, view, state) })

    return (
      <div
        class={cls('code-field', props.class)}
        data-disabled={view.disabled ? 'true' : undefined}
        data-required={view.required ? 'true' : undefined}
        data-invalid={view.invalid ? 'true' : undefined}
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}
      >
        {props.label && <label id={`${id}-label`} for={`${id}-textarea`} class="code-field-label">{props.label}</label>}
        <div class="code-field-frame">
          <div class="code-field-body">
            <div class="code-field-gutter" aria-hidden="true">
              <span class="code-field-gutter-size">{view.lineCount}</span>
              <div class="code-field-gutter-content">
                <div class="code-field-markers" />
                <div class="code-field-lines">{view.lineNumbers}</div>
              </div>
            </div>
            <textarea
              id={`${id}-textarea`}
              class="code-field-textarea"
              name={props.name}
              rows={view.rows}
              defaultValue={state.initialValue}
              placeholder={view.placeholder}
              spellCheck={false}
              autoComplete="off"
              autoCapitalize="off"
              dir="ltr"
              disabled={view.disabled}
              readOnly={view.readOnly}
              required={view.behavior === 'native' && view.required}
              aria-label={view.textareaLabel}
              aria-labelledby={view.textareaLabelledby}
              aria-describedby={view.describedBy}
              aria-required={view.behavior === 'aria' && view.required ? 'true' : undefined}
              aria-invalid={view.invalid ? 'true' : undefined}
            />
          </div>
          <div class="code-field-bar">
            <div class="code-field-meta">
              {view.language && <span class="code-field-language">{view.language}</span>}
              <span id={`${id}-summary`} class="code-field-summary">{view.diagnosticSummary}</span>
            </div>
            <span class="code-field-cursor">{view.cursorText}</span>
          </div>
          <ul id={`${id}-diagnostics`} class="code-field-diagnostics" aria-label={view.labels.diagnostics} hidden={view.diagnostics.length === 0}>
            {view.diagnostics.map(diag => (
              <li key={`${diag.index}-${diag.line}-${diag.column}`}>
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
            ))}
          </ul>
          <p class="code-field-diagnostics-more" hidden={!view.moreDiagnostics}>{view.moreDiagnostics}</p>
        </div>
        <div class="code-field-helper">
          {props.description && <p id={`${id}-description`} class="code-field-description">{props.description}</p>}
          <p id={`${id}-error`} class="code-field-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
        </div>
        <p class="code-field-status" role="status">{view.status}</p>
      </div>
    )
  }
}
