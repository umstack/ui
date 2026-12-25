import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, connectSignaturePad, SignaturePadState, syncSignaturePad } from '@umstack/core'
import type { AccessibilityProps, I18nContextValue, Radius, SignaturePadOptions, SignaturePadVariant } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/signature-pad'

export { parseSignature, signatureToPng } from '@umstack/core'
export type { Signature, SignaturePadLabels, SignaturePadVariant, SignaturePngOptions } from '@umstack/core'

export interface SignaturePadProps
  extends AccessibilityProps, Omit<SignaturePadOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: SignaturePadVariant
  radius?: Radius
  name?: string
  /** Receives the signature as an SVG document, or an empty string. */
  onValueChange?: (value: string) => void
  class?: string
  mix?: MixValue<HTMLDivElement>
}

const fieldOptions = (props: SignaturePadProps, contextI18n: I18nContextValue): SignaturePadOptions => ({
  ...props,
  i18n: props.i18n ?? contextI18n,
  ariaLabel: props['aria-label'],
  ariaLabelledby: props['aria-labelledby'],
  ariaDescribedby: props['aria-describedby'],
})

export function SignaturePad(handle: Handle<SignaturePadProps>) {
  const contextI18n = useI18n(handle)
  const id = `${handle.id}-signature-pad`
  const state = new SignaturePadState(id, fieldOptions(handle.props, contextI18n()))
  let root: HTMLDivElement | undefined
  const bind = ref((node: HTMLDivElement, signal) => {
    root = node
    const disconnect = connectSignaturePad(node, state, {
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
    const { variant = 'flat', radius } = props
    state.sync(fieldOptions(props, contextI18n()))
    const view = state.view
    handle.queueTask(() => { if (root) syncSignaturePad(root, view) })
    return (
      <div
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}
        class={cls('signature-pad', props.class)}
        role="group"
        aria-label={view.groupLabel}
        aria-labelledby={view.groupLabelledby}
        data-variant={variant}
        data-radius={radius}
        data-disabled={props.disabled ? 'true' : undefined}
        data-readonly={props.readOnly ? 'true' : undefined}
        data-required={props.required ? 'true' : undefined}
        data-invalid={view.error ? 'true' : undefined}
      >
        {props.label && (
          <label id={`${id}-label`} for={`${id}-input`} class="signature-pad-label">{props.label}</label>
        )}
        <div class="signature-pad-surface" data-blank={view.blank ? '' : undefined}>
          <svg class="signature-pad-image" viewBox="0 0 480 160" role="img" aria-label={view.imageLabel}>
            <g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
              <path class="signature-pad-ink" d={view.path} />
              <path class="signature-pad-live" />
            </g>
            <text
              class="signature-pad-name"
              x="240"
              y={view.nameY}
              text-anchor="middle"
              font-family="Segoe Script, Snell Roundhand, cursive"
              font-size={view.nameSize}
              fill="currentColor"
            >
              {view.name}
            </text>
          </svg>
          <span class="signature-pad-hint" aria-hidden="true">{view.labels.hint}</span>
        </div>
        <div class="signature-pad-actions">
          <button
            type="button"
            class="signature-pad-button"
            data-action="undo"
            disabled={view.locked}
            aria-disabled={view.canUndo ? undefined : 'true'}
          >
            {view.labels.undo}
          </button>
          <button
            type="button"
            class="signature-pad-button"
            data-action="clear"
            disabled={view.locked}
            aria-disabled={view.canClear ? undefined : 'true'}
          >
            {view.labels.clear}
          </button>
        </div>
        <label for={`${id}-input`} class="signature-pad-type">{view.labels.type}</label>
        <input
          type="text"
          id={`${id}-input`}
          class="signature-pad-input"
          dir="auto"
          autoComplete="name"
          spellCheck={false}
          maxLength={100}
          value={view.text}
          disabled={props.disabled}
          readOnly={props.readOnly}
          required={view.behavior === 'native' && view.inputRequired}
          aria-required={view.behavior === 'aria' && view.inputRequired ? 'true' : undefined}
          aria-describedby={view.describedBy}
          aria-invalid={view.error ? 'true' : undefined}
        />
        <input type="hidden" class="signature-pad-value" name={props.name} value={view.value} disabled={props.disabled} />
        {props.description && <p id={`${id}-description`} class="signature-pad-description">{props.description}</p>}
        <p id={`${id}-error`} class="signature-pad-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
        <p class="signature-pad-status" role="status">{view.status}</p>
      </div>
    )
  }
}
