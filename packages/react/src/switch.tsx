import '@umstack/core/css/switch'
import type { SemanticColor, Size } from '@umstack/core'
import { useLayoutEffect, useRef } from 'react'
import type { ReactNode, Ref, ChangeEvent, MouseEvent } from 'react'

const preventReadOnlyClick = (event: MouseEvent<HTMLInputElement>) => event.preventDefault()

export interface SwitchProps {
  color?: SemanticColor
  size?: Size
  disableAnimation?: boolean
  id?: string
  name?: string
  value?: string
  checked?: boolean
  defaultChecked?: boolean
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  startContent?: ReactNode
  endContent?: ReactNode
  thumbIcon?: ReactNode
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  className?: string
  ref?: Ref<HTMLLabelElement>
  onChange?: (e: ChangeEvent<HTMLInputElement>) => void
  children?: ReactNode
}

export function Switch({
  color = 'primary',
  size = 'md',
  disableAnimation,
  id,
  name,
  value,
  checked,
  defaultChecked,
  disabled,
  readOnly,
  required,
  startContent,
  endContent,
  thumbIcon,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  className,
  ref,
  onChange,
  children,
}: SwitchProps) {
  const inputValue = value ?? 'on'
  const inputRef = useRef<HTMLInputElement>(null)
  const initialChecked = useRef(defaultChecked ?? false)
  const checkedRef = useRef(checked)
  checkedRef.current = checked

  useLayoutEffect(() => {
    const input = inputRef.current
    const form = input?.form
    if (!input || !form) return
    let active = true
    // Wait for later listeners, which may cancel, and for the browser's own reset.
    const reset = (event: Event) => setTimeout(() => {
      if (active && !event.defaultPrevented && checkedRef.current !== undefined) input.checked = checkedRef.current
    })
    form.addEventListener('reset', reset)
    return () => { active = false; form.removeEventListener('reset', reset) }
  }, [])

  return (
    <label
      ref={ref}
      className={className ? `switch ${className}` : 'switch'}
      data-color={color}
      data-size={size}
      data-disabled={disabled ? 'true' : undefined}
      data-readonly={readOnly ? 'true' : undefined}
      {...(disableAnimation ? { 'data-disable-animation': '' } : {})}
    >
      <input
        ref={inputRef}
        className="switch-input"
        type="checkbox"
        role="switch"
        id={id}
        name={name}
        value={inputValue}
        checked={checked}
        defaultChecked={checked === undefined ? initialChecked.current : undefined}
        disabled={disabled}
        readOnly={readOnly}
        aria-readonly={readOnly ? 'true' : undefined}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
        aria-describedby={ariaDescribedby}
        required={required && !readOnly}
        onClick={readOnly ? preventReadOnlyClick : undefined}
        onChange={disabled || readOnly || !onChange ? undefined : onChange}
      />
      <span className="switch-wrapper" aria-hidden="true">
        {startContent && <span className="switch-start-content">{startContent}</span>}
        <span className="switch-thumb">
          {thumbIcon && <span className="switch-thumb-icon">{thumbIcon}</span>}
        </span>
        {endContent && <span className="switch-end-content">{endContent}</span>}
      </span>
      {children && <span className="switch-label">{children}</span>}
    </label>
  )
}
