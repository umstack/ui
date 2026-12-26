import '@umstack/core/css/radio'
import { cls } from '@umstack/core'
import type { SemanticColor, Size, Orientation } from '@umstack/core'
import { omit, createContext, createEffect, createUniqueId, onSettled, untrack, useContext, Show } from 'solid-js'
import type { JSX } from '@solidjs/web'

interface RadioGroupContextValue {
  name?: string
  value?: string
  defaultValue?: string
  color?: SemanticColor
  size?: Size
  disabled?: boolean
  required?: boolean
  onChange?: (value: string) => void
  register?: (sync: () => void) => () => void
  syncAll?: () => void
}

const RadioGroupContext = createContext<RadioGroupContextValue>({})

export interface RadioGroupProps {
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  name?: string
  value?: string
  defaultValue?: string
  color?: SemanticColor
  size?: Size
  orientation?: Orientation
  disabled?: boolean
  required?: boolean
  class?: string
  onChange?: (value: string) => void
  onValueChange?: (value: string) => void
  children?: JSX.Element
}

export function RadioGroup(props: RadioGroupProps) {
  const others = omit(props,
    'name',
    'value',
    'defaultValue',
    'color',
    'size',
    'orientation',
    'disabled',
    'required',
    'class',
    'onChange',
    'onValueChange',
    'children'
  )
  const generatedName = `radio-group-${createUniqueId()}`
  const syncers = new Set<() => void>()

  const register = (sync: () => void) => {
    syncers.add(sync)
    return () => { syncers.delete(sync) }
  }

  const syncAll = () => {
    for (const sync of syncers) sync()
  }

  const handleChange = (value: string) => {
    props.onChange?.(value)
    props.onValueChange?.(value)
  }

  return (
    <RadioGroupContext
      value={{
        get name() { return props.name ?? generatedName },
        get value() { return props.value },
        get defaultValue() { return props.defaultValue },
        get color() { return props.color },
        get size() { return props.size },
        get disabled() { return props.disabled },
        get required() { return props.required },
        onChange: handleChange,
        register,
        syncAll,
      }}
    >
      <div
        class={cls('radio-group', props.class)}
        role="radiogroup"
        aria-orientation={props.orientation === 'horizontal' ? 'horizontal' : 'vertical'}
        aria-disabled={props.disabled ? 'true' : undefined}
        aria-required={props.required ? 'true' : undefined}
        data-orientation={props.orientation}
        data-disabled={props.disabled ? 'true' : undefined}
        {...others}
      >
        {props.children}
      </div>
    </RadioGroupContext>
  )
}

export interface RadioProps {
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  value: string
  color?: SemanticColor
  size?: Size
  disabled?: boolean
  description?: string
  class?: string
  children?: JSX.Element
}

export function Radio(props: RadioProps) {
  const group = useContext(RadioGroupContext)

  const resolvedColor = () => props.color ?? group.color
  const resolvedSize = () => props.size ?? group.size
  const resolvedDisabled = () => Boolean(group.disabled || props.disabled)
  const resolvedRequired = () => Boolean(group.required)
  const resolvedName = () => group.name
  const resolvedChecked = () =>
    group.value !== undefined ? group.value === props.value : undefined
  const resolvedDefaultChecked = () =>
    resolvedChecked() === undefined && group.defaultValue !== undefined
      ? group.defaultValue === props.value
      : undefined

  let input: HTMLInputElement | undefined

  function sync() {
    if (!input) return
    const next = resolvedChecked()
    if (next !== undefined && input.checked !== next) input.checked = next
  }

  createEffect(resolvedChecked, () => untrack(() => sync()))

  onSettled(() => {
    untrack(() => {
      if (input) {
        if (resolvedDefaultChecked()) {
          input.defaultChecked = true
          input.checked = true
        }
        sync()
      }
    })
    return group.register?.(sync)
  })

  return (
    <label
      class={cls('radio', props.class)}
      data-color={resolvedColor()}
      data-size={resolvedSize()}
    >
      <input
        ref={input}
        aria-label={props['aria-label']}
        aria-labelledby={props['aria-labelledby']}
        aria-describedby={props['aria-describedby']}
        class="radio-input"
        type="radio"
        name={resolvedName()}
        value={props.value}
        disabled={resolvedDisabled()}
        required={resolvedRequired()}
        onChange={() => {
          group.onChange?.(props.value)
          if (group.value !== undefined) group.syncAll?.()
        }}
      />
      <span class="radio-label-wrapper">
        <span class="radio-label">{props.children}</span>
        <Show when={props.description}>
          <span class="radio-description">{props.description}</span>
        </Show>
      </span>
    </label>
  )
}
