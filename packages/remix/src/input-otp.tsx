import { on, ref } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import { cls } from '@umstack/core'
import type { SemanticColor, Size } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/input-otp'

export interface InputOTPSetup {
  color?: SemanticColor
  size?: Size
}

export interface InputOTPProps {
  'aria-label'?: string
  value?: string
  defaultValue?: string
  length?: number
  /** Submits the whole code under this name in the surrounding form. */
  name?: string
  disabled?: boolean
  readOnly?: boolean
  onValueChange?: (value: string) => void
  onComplete?: (value: string) => void
  class?: string
}

export function InputOTP(handle: Handle<InputOTPProps & { setup?: InputOTPSetup }>) {
  const setup = handle.props.setup ?? {}

  let { color, size } = setup
  const i18n = useI18n(handle)
  let props: InputOTPProps = {}
  let length = 6
  let cells: string[] | undefined
  let currentCells: string[] = []
  let lastCompleted: string | null = null
  let initialized = false
  let initialValue = ''
  const inputRefs: Array<HTMLInputElement | undefined> = []

  const fromValue = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, length)
    return Array.from({ length }, (_, index) => digits[index] ?? '')
  }
  const syncCells = () => {
    inputRefs.forEach((input, index) => {
      if (input) input.value = currentCells[index] ?? ''
    })
  }
  const emitChange = (next: string[]) => {
    if (props.disabled || props.readOnly) return
    const joined = next.join('')
    if (props.value === undefined) {
      cells = next
      currentCells = next
    }
    syncCells()
    props.onValueChange?.(joined)
    if (joined.length === length) {
      if (lastCompleted !== joined) {
        lastCompleted = joined
        props.onComplete?.(joined)
      }
    } else {
      lastCompleted = null
    }
    syncCells()
    handle.update()
  }

  const bindForm = ref((node: HTMLDivElement, signal) => {
    node.closest('form')?.addEventListener('reset', event => setTimeout(() => {
      // The browser clears the cells after the event, and a later listener may still cancel it.
      if (event.defaultPrevented || signal.aborted) return
      if (props.value === undefined) {
        cells = fromValue(initialValue)
        lastCompleted = cells.every(Boolean) ? cells.join('') : null
      }
      void handle.update()
    }, 0), { signal })
  })

  return () => {
    const current = handle.props
    const ctx = i18n()

    props = current
    const requestedLength = current.length ?? 6
    length = Number.isFinite(requestedLength) ? Math.max(1, Math.floor(requestedLength)) : 6
    if (!cells) {
      initialValue = current.defaultValue ?? ''
      cells = fromValue(initialValue)
    }
    currentCells = current.value !== undefined
      ? fromValue(current.value)
      : Array.from({ length }, (_, index) => cells![index] ?? '')
    cells = currentCells
    const joined = currentCells.join('')
    if (!initialized) {
      initialized = true
      lastCompleted = joined.length === length ? joined : null
    } else if (joined.length < length && lastCompleted !== null) {
      lastCompleted = null
    }
    handle.queueTask(syncCells)

    return (
      <div
        class={cls('input-otp', current.class)}
        role="group"
        aria-label={current['aria-label'] ?? ctx.t('inputOtp.label', 'One-time password')}
        data-color={color}
        data-size={size}
        data-disabled={current.disabled ? 'true' : undefined}
        data-readonly={current.readOnly ? 'true' : undefined}
        mix={[bindForm]}
      >
        {current.name && <input type="hidden" name={current.name} value={joined} disabled={current.disabled} />}
        {Array.from({ length }, (_, i) => (
          <input
            class="input-otp-cell"
            type="text"
            inputMode="numeric"
            maxLength={i === 0 ? length : 1}
            pattern="[0-9]"
            autocomplete={i === 0 ? 'one-time-code' : 'off'}
            aria-label={ctx.t('inputOtp.digit', 'Digit {index} of {length}', { index: i + 1, length })}
            value={currentCells[i]}
            disabled={current.disabled}
            readOnly={current.readOnly}
            mix={[
              ref((node: HTMLInputElement, signal) => {
                inputRefs[i] = node
                signal.addEventListener('abort', () => {
                  if (inputRefs[i] === node) inputRefs[i] = undefined
                }, { once: true })
              }),
              on('input', event => {
                const node = event.currentTarget as HTMLInputElement
                if (props.disabled || props.readOnly) {
                  syncCells()
                  return
                }
                const digit = node.value
                if (digit && !/^\d+$/.test(digit)) {
                  syncCells()
                  return
                }
                const next = [...currentCells]
                if (digit) {
                  for (let index = 0; index < digit.length && i + index < length; index++) {
                    next[i + index] = digit[index]!
                  }
                } else {
                  next[i] = ''
                }
                emitChange(next)
                if (digit) inputRefs[Math.min(i + digit.length, length - 1)]?.focus()
              }),
              on('keydown', e => {
                if (props.disabled) return
                if (e.key === 'Backspace') {
                  if (props.readOnly) return
                  const target = currentCells[i] || i === 0 ? i : i - 1
                  const next = [...currentCells]
                  next[target] = ''
                  emitChange(next)
                  inputRefs[target]?.focus()
                  e.preventDefault()
                } else if (e.key === 'ArrowLeft' && i > 0) {
                  // rtl: codes are laid out left to right on every page, so arrows stay physical.
                  inputRefs[i - 1]?.focus()
                  e.preventDefault()
                } else if (e.key === 'ArrowRight' && i < length - 1) {
                  inputRefs[i + 1]?.focus()
                  e.preventDefault()
                }
              }),
              on('paste', e => {
                if (props.disabled || props.readOnly) return
                e.preventDefault()
                const data = e.clipboardData?.getData('text') || ''
                const digits = data.replace(/\D/g, '').slice(0, length)
                if (!digits) return
                emitChange(fromValue(digits))
                const focusIndex = Math.min(digits.length, length - 1)
                inputRefs[focusIndex]?.focus()
              }),
              on('focus', event => (event.currentTarget as HTMLInputElement).select()),
            ]}
          />
        ))}
      </div>
    )
  }
}
