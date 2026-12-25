import '@umstack/core/css/input-otp'
import { cls } from '@umstack/core'
import type { SemanticColor, Size } from '@umstack/core'
import { createEffect, createMemo, createSignal, onSettled, Repeat, Show, untrack } from 'solid-js'
import { observeFormReset } from './form-reset.js'
import { useI18n } from './i18n.js'

export interface InputOTPProps {
  'aria-label'?: string
  name?: string
  value?: string
  defaultValue?: string
  length?: number
  disabled?: boolean
  readOnly?: boolean
  color?: SemanticColor
  size?: Size
  class?: string
  ref?: (el: HTMLDivElement) => void
  onChange?: (value: string) => void
  onComplete?: (value: string) => void
}

function buildCells(value: string, length: number): string[] {
  const digits = value.replace(/\D/g, '').slice(0, length)
  return Array.from({ length }, (_, index) => digits[index] ?? '')
}

export function InputOTP(props: InputOTPProps) {
  const i18n = useI18n()
  const resolvedLength = () => {
    const raw = props.length ?? 6
    return Number.isFinite(raw) ? Math.max(1, Math.floor(raw)) : 6
  }
  const isControlled = () => props.value !== undefined
  const initialDefault = untrack(() => props.defaultValue ?? '')

  const initialCells = buildCells(
    untrack(() => (props.value !== undefined ? props.value : initialDefault)),
    untrack(resolvedLength),
  )
  const [localCells, setLocalCells] = createSignal<string[]>(initialCells)
  let pendingCells: string[] | null = null

  const currentCells = createMemo(() => {
    const len = resolvedLength()
    const cells = localCells()
    pendingCells = null
    if (isControlled()) {
      const normalized = (props.value ?? '').replace(/\D/g, '').slice(0, len)
      return cells.length === len && cells.join('') === normalized
        ? cells
        : buildCells(props.value ?? '', len)
    }
    return cells.length === len
      ? cells
      : Array.from({ length: len }, (_, index) => cells[index] ?? '')
  })

  function readLatestCells(): string[] {
    const len = untrack(resolvedLength)
    if (pendingCells && pendingCells.length === len) return pendingCells
    return untrack(currentCells)
  }

  const joinedValue = createMemo(() => currentCells().join(''))

  let wrapperEl: HTMLDivElement | undefined
  let inputRefs: (HTMLInputElement | undefined)[] = []
  let lastCompleted: string | null = untrack(() => {
    const initial = joinedValue()
    return initial.length === resolvedLength() ? initial : null
  })

  createEffect(
    () => [joinedValue(), resolvedLength()] as const,
    ([joined, len]) => {
      if (joined.length < len && lastCompleted !== null) {
        lastCompleted = null
      }
      if (inputRefs.length > len) {
        inputRefs = inputRefs.slice(0, len)
      }
    },
  )

  onSettled(() => {
    const form = inputRefs[0]?.form ?? wrapperEl?.closest('form')
    if (!form) return
    return observeFormReset(form, () => {
      const len = untrack(resolvedLength)
      if (untrack(isControlled)) {
        const cells = untrack(currentCells)
        for (let i = 0; i < len; i++) {
          const input = inputRefs[i]
          if (input) input.value = cells[i] ?? ''
        }
        return
      }
      const resetCells = buildCells(initialDefault, len)
      const resetJoined = resetCells.join('')
      lastCompleted = resetJoined.length === len ? resetJoined : null
      setLocalCells(resetCells)
    })
  })

  function updateCells(next: string[]) {
    const len = untrack(resolvedLength)
    const nextJoined = next.join('')
    pendingCells = next
    setLocalCells(next)
    untrack(() => props.onChange)?.(nextJoined)
    if (nextJoined.length === len) {
      if (lastCompleted !== nextJoined) {
        lastCompleted = nextJoined
        untrack(() => props.onComplete)?.(nextJoined)
      }
    } else {
      lastCompleted = null
    }
  }

  function handleInput(index: number, e: InputEvent & { currentTarget: HTMLInputElement }) {
    const target = e.currentTarget
    const cells = readLatestCells()
    if (props.disabled || props.readOnly) {
      target.value = cells[index] ?? ''
      return
    }
    const raw = target.value
    if (raw && !/^\d+$/.test(raw)) {
      target.value = cells[index] ?? ''
      return
    }

    const len = untrack(resolvedLength)
    const next = [...cells]
    if (raw) {
      for (let offset = 0; offset < raw.length && index + offset < len; offset++) {
        next[index + offset] = raw[offset]!
      }
      target.value = next[index] ?? ''
    } else {
      next[index] = ''
    }

    updateCells(next)

    if (raw) {
      const focusIndex = Math.min(index + raw.length, len - 1)
      inputRefs[focusIndex]?.focus()
    }
  }

  function handleKeydown(index: number, e: KeyboardEvent) {
    if (props.disabled) return
    const len = untrack(resolvedLength)
    const cells = readLatestCells()
    if (e.key === 'Backspace') {
      if (props.readOnly) return
      e.preventDefault()
      const target = cells[index] || index === 0 ? index : index - 1
      if (cells[target] !== '') {
        const next = [...cells]
        next[target] = ''
        updateCells(next)
      }
      inputRefs[target]?.focus()
    } else if (e.key === 'ArrowLeft' && index > 0) {
      // rtl: codes are laid out left to right on every page, so arrows stay physical.
      e.preventDefault()
      inputRefs[index - 1]?.focus()
    } else if (e.key === 'ArrowRight' && index < len - 1) {
      e.preventDefault()
      inputRefs[index + 1]?.focus()
    }
  }

  function handlePaste(e: ClipboardEvent) {
    e.preventDefault()
    if (props.disabled || props.readOnly) return
    const data = e.clipboardData?.getData('text') || ''
    const len = untrack(resolvedLength)
    const digits = data.replace(/\D/g, '').slice(0, len)
    // Pasted text without digits must not erase the code already entered.
    if (!digits) return
    updateCells(buildCells(digits, len))
    const focusIndex = Math.min(digits.length, len - 1)
    inputRefs[focusIndex]?.focus()
  }

  return (
    <div
      ref={(node: HTMLDivElement) => {
        wrapperEl = node
        untrack(() => props.ref?.(node))
      }}
      class={cls('input-otp', props.class)}
      role="group"
      aria-label={props['aria-label'] ?? i18n().t('inputOtp.label', 'One-time password')}
      data-color={props.color}
      data-size={props.size}
      data-disabled={props.disabled ? 'true' : undefined}
      data-readonly={props.readOnly ? 'true' : undefined}
    >
      <Show when={props.name}>
        <input
          type="hidden"
          name={props.name}
          value={joinedValue()}
          disabled={props.disabled}
        />
      </Show>
      <Repeat count={resolvedLength()}>
        {(i) => (
          <input
            ref={(el) => {
              inputRefs[i] = el
            }}
            class="input-otp-cell"
            type="text"
            inputmode="numeric"
            maxlength={i === 0 ? resolvedLength() : 1}
            pattern="[0-9]"
            autocomplete={i === 0 ? 'one-time-code' : 'off'}
            aria-label={i18n().t('inputOtp.digit', 'Digit {index} of {length}', { index: i + 1, length: resolvedLength() })}
            value={currentCells()[i] ?? ''}
            disabled={props.disabled}
            readonly={props.readOnly}
            onInput={(e) => handleInput(i, e)}
            onKeyDown={(e) => handleKeydown(i, e)}
            onPaste={handlePaste}
            onFocus={(e) => e.currentTarget.select()}
          />
        )}
      </Repeat>
    </div>
  )
}
