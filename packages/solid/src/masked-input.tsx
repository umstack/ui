import { createEffect, createMemo, createSignal, createUniqueId, flush, onSettled, Show, untrack } from 'solid-js'
import { cls, InputMaskController, maskedInputView } from '@umstack/core'
import type { AccessibilityProps, InputMaskValue, MaskedInputOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/input'
import '@umstack/core/css/masked-input'

export type { InputMaskDefinition, InputMaskPreset, InputMaskSlot, InputMaskSource, InputMaskValue } from '@umstack/core'

export interface MaskedInputProps extends AccessibilityProps, MaskedInputOptions {
  /** Receives the raw value, then the shown text and whether every slot is filled. */
  onValueChange?: (value: string, details: InputMaskValue) => void
  class?: string
  ref?: (element: HTMLDivElement) => void
}

export function MaskedInput(props: MaskedInputProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const id = createUniqueId()
  const options = (): MaskedInputOptions => ({
    mask: props.mask,
    value: props.value,
    defaultValue: props.defaultValue,
    submitValue: props.submitValue,
    incompleteMessage: props.incompleteMessage,
    i18n: i18n(),
    inputMode: props.inputMode,
    description: props.description,
    errorMessage: props.errorMessage,
  })
  const view = createMemo(() => maskedInputView(id, options(), props['aria-describedby']))
  // The controller owns the live values, so the markup only supplies the first ones.
  // Plain constants: Solid would write a member expression again whenever another attribute changes.
  const { masked: initialMasked, submitted: initialSubmitted } = untrack(view)
  const placement = () => props.labelPlacement ?? 'outside'
  const [version, setVersion] = createSignal(0)
  let input: HTMLInputElement | undefined
  let hiddenInput: HTMLInputElement | undefined
  let controller: InputMaskController | undefined

  createEffect(() => [options(), version()] as const, ([next]) => { controller?.update(next) })
  onSettled(() => {
    controller = new InputMaskController(input!, untrack(options), {
      hiddenInput,
      onValueChange: details => props.onValueChange?.(details.value, details),
      onSettle: () => {
        setVersion(value => value + 1)
        flush()
      },
    })
    return () => controller?.dispose()
  })

  return (
    <div
      ref={node => { untrack(() => props.ref?.(node)) }}
      class={cls('input-wrapper masked-input-wrapper', props.class)}
      data-variant={props.variant}
      data-color={props.color}
      data-size={props.size}
      data-radius={props.radius}
      data-label-placement={placement()}
      data-disabled={props.disabled ? 'true' : undefined}
      data-required={props.required ? 'true' : undefined}
      data-invalid={props.errorMessage ? 'true' : undefined}
    >
      <Show when={props.label && placement() !== 'inside'}>
        <label for={id} class="input-label">{props.label}</label>
      </Show>
      <div class="input-field-wrapper">
        <Show when={props.label && placement() === 'inside'}>
          <label for={id} class="input-label">{props.label}</label>
        </Show>
        <div class="input-inner-wrapper">
          <input
            ref={node => { input = node }}
            id={id}
            type="text"
            class="input"
            dir="ltr"
            inputmode={view().inputMode}
            autocomplete={props.autoComplete ?? 'off'}
            autocapitalize="none"
            autocorrect="off"
            spellcheck="false"
            value={initialMasked}
            placeholder={props.placeholder}
            disabled={props.disabled}
            readonly={props.readOnly}
            required={props.required}
            aria-label={props['aria-label']}
            aria-labelledby={props['aria-labelledby']}
            aria-describedby={view().describedBy}
            aria-invalid={props.errorMessage ? 'true' : undefined}
          />
          <input ref={node => { hiddenInput = node }} type="hidden" name={props.name} value={initialSubmitted} disabled={props.disabled} />
        </div>
      </div>
      <Show when={view().helper}>
        <div class="input-helper" id={`${id}-helper`}>
          <span class={props.errorMessage ? 'input-error' : 'input-description'}>{view().helper}</span>
        </div>
      </Show>
    </div>
  )
}
