<script lang="ts">
  import '@umstack/core/css/input-otp'
  import type { SemanticColor, Size } from '@umstack/core/types'
  import { onMount, untrack } from 'svelte'
  import { useI18n } from './i18n.svelte.js'

  interface Props {
    color?: SemanticColor
    size?: Size
    length?: number
    name?: string
    value?: string
    disabled?: boolean
    readOnly?: boolean
    onComplete?: (value: string) => void
  }

  let {
    color,
    size,
    length = 6,
    name,
    value = $bindable(''),
    disabled = false,
    readOnly = false,
    onComplete,
  }: Props = $props()

  const i18n = useI18n()
  const resolvedLength = $derived(
    Number.isFinite(length) ? Math.max(1, Math.floor(length)) : 6,
  )

  function fromValue(val: string, len: number): string[] {
    const digits = val.replace(/\D/g, '').slice(0, len)
    return Array.from({ length: len }, (_, i) => digits[i] ?? '')
  }

  const initialValue = untrack(() => value || '')
  let cells = $state<string[]>(fromValue(initialValue, untrack(() => resolvedLength)))
  const joinedValue = $derived(cells.join(''))
  let lastCompleted: string | null = untrack(() =>
    cells.join('').length === resolvedLength ? cells.join('') : null,
  )
  const inputRefs: Array<HTMLInputElement | undefined> = []
  let groupRef: HTMLDivElement | undefined

  function syncInputs() {
    for (let i = 0; i < resolvedLength; i++) {
      const input = inputRefs[i]
      if (input) input.value = cells[i] ?? ''
    }
  }

  $effect(() => {
    const len = resolvedLength
    untrack(() => {
      if (cells.length !== len) {
        cells = Array.from({ length: len }, (_, i) => cells[i] ?? '')
        inputRefs.length = len
      }
      if (cells.join('').length < len) lastCompleted = null
    })
  })

  $effect(() => {
    const external = value || ''
    untrack(() => {
      if (external !== cells.join('')) {
        cells = fromValue(external, resolvedLength)
        syncInputs()
      }
      const current = cells.join('')
      lastCompleted = current.length === resolvedLength ? current : null
    })
  })

  function setRef(i: number) {
    return (el: HTMLInputElement) => {
      inputRefs[i] = el
      return () => {
        if (inputRefs[i] === el) inputRefs[i] = undefined
      }
    }
  }

  function commit(next: string[]) {
    if (disabled || readOnly) return
    const nextJoined = next.join('')
    cells = next
    syncInputs()
    value = nextJoined
    if (nextJoined.length === resolvedLength) {
      if (lastCompleted !== nextJoined) {
        lastCompleted = nextJoined
        onComplete?.(nextJoined)
      }
    } else {
      lastCompleted = null
    }
  }

  function onInput(index: number, event: Event) {
    const target = event.target as HTMLInputElement
    if (disabled || readOnly) {
      syncInputs()
      return
    }
    const digit = target.value
    if (digit && !/^\d+$/.test(digit)) {
      target.value = cells[index] ?? ''
      return
    }

    const next = [...cells]
    if (digit) {
      for (let offset = 0; offset < digit.length && index + offset < resolvedLength; offset++) {
        next[index + offset] = digit[offset]!
      }
    } else {
      next[index] = ''
    }
    commit(next)

    if (digit) {
      inputRefs[Math.min(index + digit.length, resolvedLength - 1)]?.focus()
    }
  }

  function onKeydown(index: number, event: KeyboardEvent) {
    if (disabled) return
    if (event.key === 'Backspace') {
      if (readOnly) return
      const target = cells[index] || index === 0 ? index : index - 1
      const next = [...cells]
      next[target] = ''
      event.preventDefault()
      commit(next)
      inputRefs[target]?.focus()
    } else if (event.key === 'ArrowLeft' && index > 0) {
      // rtl: codes are laid out left to right on every page, so arrows stay physical.
      event.preventDefault()
      inputRefs[index - 1]?.focus()
    } else if (event.key === 'ArrowRight' && index < resolvedLength - 1) {
      event.preventDefault()
      inputRefs[index + 1]?.focus()
    }
  }

  function onPaste(event: ClipboardEvent) {
    event.preventDefault()
    if (disabled || readOnly) return
    const data = event.clipboardData?.getData('text') || ''
    const digits = data.replace(/\D/g, '').slice(0, resolvedLength)
    // Pasted text without digits must not erase the code already entered.
    if (!digits) return
    commit(fromValue(digits, resolvedLength))
    const focusIndex = Math.min(digits.length, resolvedLength - 1)
    inputRefs[focusIndex]?.focus()
  }

  function onFocus(event: FocusEvent) {
    ;(event.target as HTMLInputElement).select()
  }

  onMount(() => {
    const form = groupRef?.closest('form')
    if (!form) return
    let active = true
    // Wait for later listeners, which may cancel, and for the browser's own reset.
    const onReset = (event: Event) => setTimeout(() => {
      if (!active || event.defaultPrevented) return
      const resetCells = fromValue(initialValue, resolvedLength)
      const resetJoined = resetCells.join('')
      lastCompleted = resetJoined.length === resolvedLength ? resetJoined : null
      cells = resetCells
      syncInputs()
      value = resetJoined
    })
    form.addEventListener('reset', onReset)
    return () => { active = false; form.removeEventListener('reset', onReset) }
  })
</script>

<div
  bind:this={groupRef}
  class="input-otp"
  role="group"
  aria-label={i18n.t('inputOtp.label', 'One-time password')}
  data-color={color}
  data-size={size}
  data-disabled={disabled ? 'true' : undefined}
  data-readonly={readOnly ? 'true' : undefined}
>
  {#each cells as cell, i (i)}
    <input
      {@attach setRef(i)}
      class="input-otp-cell"
      type="text"
      inputmode="numeric"
      maxlength={i === 0 ? resolvedLength : 1}
      pattern="[0-9]"
      autocomplete={i === 0 ? 'one-time-code' : 'off'}
      aria-label={i18n.t('inputOtp.digit', 'Digit {index} of {length}', { index: i + 1, length: resolvedLength })}
      value={cell}
      disabled={disabled || undefined}
      readonly={readOnly || undefined}
      oninput={(e) => onInput(i, e)}
      onkeydown={(e) => onKeydown(i, e)}
      onpaste={onPaste}
      onfocus={onFocus}
    />
  {/each}
  {#if name}
    <input
      type="hidden"
      {name}
      value={joinedValue}
      disabled={disabled || undefined}
    />
  {/if}
</div>
