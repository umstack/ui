import { useId, useLayoutEffect, useRef, useState, type Ref } from 'react'
import { cls, InputMaskController, maskedInputView } from '@umstack/core'
import type { AccessibilityProps, InputMaskValue, MaskedInputOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/input'
import '@umstack/core/css/masked-input'

export type { InputMaskDefinition, InputMaskPreset, InputMaskSlot, InputMaskSource, InputMaskValue } from '@umstack/core'

export interface MaskedInputProps extends AccessibilityProps, MaskedInputOptions {
  /** Receives the raw value, then the shown text and whether every slot is filled. */
  onValueChange?: (value: string, details: InputMaskValue) => void
  className?: string
  ref?: Ref<HTMLDivElement>
}

export function MaskedInput({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  onValueChange,
  className,
  ref,
  ...options
}: MaskedInputProps) {
  'use no memo'
  const contextI18n = useI18n()
  const resolvedOptions: MaskedInputOptions = { ...options, i18n: options.i18n ?? contextI18n }
  const id = useId()
  const view = maskedInputView(id, resolvedOptions, ariaDescribedby)
  const [initial] = useState(view)
  const [, setVersion] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const hiddenRef = useRef<HTMLInputElement>(null)
  const controller = useRef<InputMaskController | undefined>(undefined)
  const latest = useRef({ options: resolvedOptions, onValueChange })

  useLayoutEffect(() => {
    latest.current = { options: resolvedOptions, onValueChange }
    controller.current?.update(resolvedOptions)
  })
  useLayoutEffect(() => {
    const current = new InputMaskController(inputRef.current!, latest.current.options, {
      hiddenInput: hiddenRef.current,
      onValueChange: details => latest.current.onValueChange?.(details.value, details),
      onSettle: () => setVersion(version => version + 1),
    })
    controller.current = current
    return () => {
      current.dispose()
      controller.current = undefined
    }
  }, [])

  const { label, labelPlacement = 'outside', errorMessage, disabled, required } = options
  const labelElement = label && <label htmlFor={id} className="input-label">{label}</label>

  // Both inputs stay uncontrolled: the controller owns their live values, the caret, and undo.
  return (
    <div
      ref={ref}
      className={cls('input-wrapper masked-input-wrapper', className)}
      data-variant={options.variant}
      data-color={options.color}
      data-size={options.size}
      data-radius={options.radius}
      data-label-placement={labelPlacement}
      data-disabled={disabled ? 'true' : undefined}
      data-required={required ? 'true' : undefined}
      data-invalid={errorMessage ? 'true' : undefined}
    >
      {labelPlacement !== 'inside' && labelElement}
      <div className="input-field-wrapper">
        {labelPlacement === 'inside' && labelElement}
        <div className="input-inner-wrapper">
          <input
            ref={inputRef}
            id={id}
            type="text"
            className="input"
            dir="ltr"
            inputMode={view.inputMode}
            autoComplete={options.autoComplete ?? 'off'}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            defaultValue={initial.masked}
            placeholder={options.placeholder}
            disabled={disabled}
            readOnly={options.readOnly}
            required={required}
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledby}
            aria-describedby={view.describedBy}
            aria-invalid={errorMessage ? 'true' : undefined}
          />
          <input ref={hiddenRef} type="hidden" name={options.name} defaultValue={initial.submitted} disabled={disabled} />
        </div>
      </div>
      {view.helper && (
        <div className="input-helper" id={`${id}-helper`}>
          <span className={errorMessage ? 'input-error' : 'input-description'}>{view.helper}</span>
        </div>
      )}
    </div>
  )
}
