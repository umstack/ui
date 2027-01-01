import { createEffect, createMemo, createSignal, createUniqueId, omit, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { connectSignaturePad, SignaturePadState, syncSignaturePad } from '@umstack/core'
import type { I18nContextValue, Radius, SignaturePadOptions, SignaturePadVariant } from '@umstack/core'
import { useI18n } from './i18n.js'
import { onConnected } from './on-connected.js'
import '@umstack/core/css/signature-pad'

export { parseSignature, signatureToPng } from '@umstack/core'
export type { Signature, SignaturePadLabels, SignaturePadVariant, SignaturePngOptions } from '@umstack/core'

type FieldOptions = Omit<SignaturePadOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface SignaturePadProps extends FieldOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof FieldOptions> {
  variant?: SignaturePadVariant
  radius?: Radius
  name?: string
  /** Receives the signature as an SVG document, or an empty string. */
  onValueChange?: (value: string) => void
}

const text = (value: unknown) => typeof value === 'string' ? value : undefined

const fieldOptions = (props: SignaturePadProps, i18n: I18nContextValue): SignaturePadOptions => ({
  value: props.value,
  defaultValue: props.defaultValue,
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

export function SignaturePad(props: SignaturePadProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const rest = omit(
    props,
    'value', 'defaultValue', 'labels', 'i18n', 'required', 'disabled', 'readOnly', 'label',
    'description', 'errorMessage', 'validationBehavior', 'aria-label', 'aria-labelledby', 'aria-describedby',
    'variant', 'radius', 'name', 'onValueChange', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-signature-pad`
  const state = untrack(() => new SignaturePadState(id, fieldOptions(props, i18n())))
  const [version, setVersion] = createSignal(0)
  let root: HTMLDivElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(fieldOptions(props, i18n()))
    return state.view
  })

  createEffect(view, current => { if (root) syncSignaturePad(root, current) })
  onConnected(flushChanges => connectSignaturePad(root!, state, {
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
      class={['signature-pad', props.class]}
      role="group"
      aria-label={view().groupLabel}
      aria-labelledby={view().groupLabelledby}
      data-variant={props.variant ?? 'flat'}
      data-radius={props.radius}
      data-disabled={props.disabled ? 'true' : undefined}
      data-readonly={props.readOnly ? 'true' : undefined}
      data-required={props.required ? 'true' : undefined}
      data-invalid={view().error ? 'true' : undefined}
    >
      <Show when={props.label}>
        <label id={`${id}-label`} for={`${id}-input`} class="signature-pad-label">{props.label}</label>
      </Show>
      <div class="signature-pad-surface" data-blank={view().blank ? '' : undefined}>
        <svg class="signature-pad-image" viewBox="0 0 480 160" role="img" aria-label={view().imageLabel}>
          <g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
            <path class="signature-pad-ink" d={view().path} />
            <path class="signature-pad-live" />
          </g>
          <text
            class="signature-pad-name"
            x="240"
            y={view().nameY}
            text-anchor="middle"
            font-family="Segoe Script, Snell Roundhand, cursive"
            font-size={String(view().nameSize)}
            fill="currentColor"
          >
            {view().name}
          </text>
        </svg>
        <span class="signature-pad-hint" aria-hidden="true">{view().labels.hint}</span>
      </div>
      <div class="signature-pad-actions">
        <button
          type="button"
          class="signature-pad-button"
          data-action="undo"
          disabled={view().locked}
          aria-disabled={view().canUndo ? undefined : 'true'}
        >
          {view().labels.undo}
        </button>
        <button
          type="button"
          class="signature-pad-button"
          data-action="clear"
          disabled={view().locked}
          aria-disabled={view().canClear ? undefined : 'true'}
        >
          {view().labels.clear}
        </button>
      </div>
      <label for={`${id}-input`} class="signature-pad-type">{view().labels.type}</label>
      <input
        type="text"
        id={`${id}-input`}
        class="signature-pad-input"
        dir="auto"
        autocomplete="name"
        spellcheck="false"
        maxlength={100}
        value={view().text}
        disabled={props.disabled}
        readonly={props.readOnly}
        required={view().behavior === 'native' && view().inputRequired}
        aria-required={view().behavior === 'aria' && view().inputRequired ? 'true' : undefined}
        aria-describedby={view().describedBy}
        aria-invalid={view().error ? 'true' : undefined}
      />
      <input type="hidden" class="signature-pad-value" name={props.name} value={view().value} disabled={props.disabled} />
      <Show when={props.description}>
        <p id={`${id}-description`} class="signature-pad-description">{props.description}</p>
      </Show>
      <p id={`${id}-error`} class="signature-pad-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
      <p class="signature-pad-status" role="status">{view().status}</p>
    </div>
  )
}
