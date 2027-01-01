import '@umstack/core/css/consent-field'
import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, connectConsentField, ConsentFieldState, syncConsentField } from '@umstack/core'
import type { AccessibilityProps, ConsentFieldOptions, ConsentRecord, I18nContextValue } from '@umstack/core'
import { useI18n } from './i18n.js'

export type { ConsentFieldLabels, ConsentRecord } from '@umstack/core'

export interface ConsentFieldProps
  extends AccessibilityProps, Omit<ConsentFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  onConsentChange?: (record: ConsentRecord) => void
  class?: string
  mix?: MixValue<HTMLDivElement>
}

const fieldOptions = (props: ConsentFieldProps, contextI18n: I18nContextValue): ConsentFieldOptions => ({
  ...props,
  i18n: props.i18n ?? contextI18n,
  ariaLabel: props['aria-label'],
  ariaLabelledby: props['aria-labelledby'],
  ariaDescribedby: props['aria-describedby'],
})

export function ConsentField(handle: Handle<ConsentFieldProps>) {
  const contextI18n = useI18n(handle)
  const id = `${handle.id}-consent-field`
  const state = new ConsentFieldState(id, fieldOptions(handle.props, contextI18n()))
  let root: HTMLDivElement | undefined
  const bind = ref((node: HTMLDivElement, signal) => {
    root = node
    const disconnect = connectConsentField(node, state, {
      onConsentChange: record => handle.props.onConsentChange?.(record),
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
    handle.queueTask(() => { if (root) syncConsentField(root, view) })
    const submitMeta = view.agreed && !props.disabled
    return (
      <div
        class={cls('consent-field', props.class)}
        data-disabled={props.disabled ? 'true' : undefined}
        data-readonly={props.readOnly ? 'true' : undefined}
        data-invalid={view.error ? 'true' : undefined}
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}
      >
        <label for={`${id}-input`} class="consent-field-row">
          <input
            id={`${id}-input`}
            type="checkbox"
            name={view.checkboxName}
            value={view.checkboxValue}
            class="consent-field-input"
            checked={view.agreed}
            disabled={props.disabled}
            required={view.behavior === 'native' && view.required}
            aria-required={view.behavior === 'aria' && view.required ? 'true' : undefined}
            aria-label={view.inputLabel}
            aria-labelledby={view.labelledBy}
            aria-describedby={view.describedBy}
            aria-invalid={view.error ? 'true' : undefined}
          />
          <span class="consent-field-body">
            <span id={`${id}-text`} class="consent-field-text">{view.text}</span>
            <span id={`${id}-meta`} class="consent-field-meta">{view.versionLabel} · SHA-256: {view.hash.slice(0, 12)}…</span>
          </span>
        </label>
        {props.description && <p id={`${id}-description`} class="consent-field-description">{props.description}</p>}
        <p id={`${id}-error`} class="consent-field-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
        <p class="consent-field-status" role="status">{view.status}</p>
        <input type="hidden" class="consent-field-version" name={view.versionName} value={view.version} disabled={!submitMeta} />
        <input type="hidden" class="consent-field-hash" name={view.hashName} value={view.hash} disabled={!submitMeta} />
      </div>
    )
  }
}
