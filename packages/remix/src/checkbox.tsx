import { on, ref } from '@remix-run/component'
import type { Handle, RemixNode } from '@remix-run/component'
import { cls, mergeAriaIds } from '@umstack/core'
import type { SemanticColor, Size, Radius } from '@umstack/core'
import '@umstack/core/css/checkbox'
import { CheckboxGroup } from './checkbox-group.js'

export interface CheckboxSetup {
  color?: SemanticColor
  size?: Size
  radius?: Radius
  lineThrough?: boolean
  disableAnimation?: boolean
}

export interface CheckboxProps {
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  name?: string
  value?: string
  checked?: boolean
  defaultChecked?: boolean
  indeterminate?: boolean
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  onValueChange?: (checked: boolean) => void
  class?: string
  children?: RemixNode
}

export function Checkbox(handle: Handle<CheckboxProps & { setup?: CheckboxSetup }>) {
  const setup = handle.props.setup ?? {}

  let { color, size, radius, lineThrough, disableAnimation } = setup
  const group = handle.context.get(CheckboxGroup)
  let inputElement: HTMLInputElement | undefined
  let sync = () => {}
  let shown = readGroup()
  if (group) {
    const refresh = () => {
      const now = readGroup()
      // Most boxes stay as they are after a change in the group, but a form reset may have changed the input itself.
      if (now.look === shown.look && now.checked === shown.checked && now.defaultChecked === shown.defaultChecked) sync()
      else void handle.update()
    }
    group.checkboxes.add(refresh)
    handle.signal.addEventListener('abort', () => { group.checkboxes.delete(refresh) }, { once: true })
  }

  function readGroup() {
    const value = handle.props.value ?? 'on'
    return { look: group?.look, checked: group?.selected.has(value), defaultChecked: group?.defaultSelected.has(value) }
  }

  return () => {
    const {
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    name,
    value,
    checked,
    defaultChecked,
    indeterminate,
    disabled,
    readOnly,
    required,
    onValueChange,
    class: className,
    children,
  } = handle.props

    shown = readGroup()
    const { look } = shown
    const resolvedDisabled = disabled || look?.disabled
    const resolvedReadOnly = readOnly || look?.readOnly
    const resolvedChecked = group ? shown.checked : checked
    const resolvedDefault = group ? shown.defaultChecked : defaultChecked
    const nativeError = look?.nativeError ?? ''
    sync = () => {
      if (!inputElement) return
      inputElement.indeterminate = Boolean(indeterminate)
      inputElement.setCustomValidity(nativeError)
      if (resolvedChecked !== undefined && inputElement.checked !== resolvedChecked) inputElement.checked = resolvedChecked
    }
    handle.queueTask(sync)
    return (
    <label
      class={cls('checkbox', className)}
      data-color={color ?? look?.color}
      data-size={size ?? look?.size}
      data-radius={radius ?? look?.radius}
      {...((lineThrough ?? look?.lineThrough) && { 'data-line-through': '' })}
      {...((disableAnimation ?? look?.disableAnimation) && { 'data-disable-animation': '' })}
    >
      <span class="checkbox-icon-wrapper">
        <input
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledby}
          class="checkbox-input"
          type="checkbox"
          name={look?.name ?? name}
          value={value}
          checked={resolvedChecked}
          defaultChecked={resolvedDefault}
          disabled={resolvedDisabled}
          readOnly={resolvedReadOnly}
          required={!resolvedReadOnly && (required || look?.required)}
          aria-checked={indeterminate ? 'mixed' : undefined}
          aria-readonly={resolvedReadOnly || undefined}
          aria-required={look?.ariaRequired}
          aria-invalid={look?.invalid}
          aria-describedby={mergeAriaIds(ariaDescribedby, look?.helperId)}
          mix={[
            ref((node: HTMLInputElement, signal) => {
              inputElement = node
              sync()
              signal.addEventListener('abort', () => { inputElement = undefined }, { once: true })
            }),
            on('click', event => { if (resolvedReadOnly) event.preventDefault() }),
            on('invalid', () => group?.reportInvalid()),
            on('change', event => {
              const input = event.currentTarget as HTMLInputElement
              if (resolvedDisabled || resolvedReadOnly) return
              const next = input.checked
              input.indeterminate = Boolean(indeterminate)
              group?.select(input.value, next)
              onValueChange?.(next)
              // A controlled checkbox waits for the next props, including when a parent declines a change.
              if (resolvedChecked !== undefined) input.checked = group ? group.selected.has(input.value) : resolvedChecked
            }),
          ]}
        />
        <span class="checkbox-icon" aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            width="1em"
            height="1em"
            fill="none"
            stroke="currentColor"
            stroke-width="3"
          >
            <polyline points="4 12 10 18 20 6" />
          </svg>
        </span>
      </span>
      {children && <span class="checkbox-label">{children}</span>}
    </label>
    )
  }
}
