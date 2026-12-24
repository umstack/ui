<script lang="ts">
  import '@umstack/core/css/input-otp'
  import type { SemanticColor, Size } from '@umstack/core/types'
  import { onMount, untrack } from 'svelte'

  interface Props {
    color?: SemanticColor
    size?: Size
    length?: number
    name?: string
    value?: string
    disabled?: boolean
    readOnly?: boolean
  }

  let {
    color,
    size,
    length = 6,
    name,
    value = $bindable(''),
    disabled = false,
    readOnly = false,
  }: Props = $props()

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
    })
  })

  $effect(() => {
    const external = value || ''
    untrack(() => {
      if (external !== cells.join('')) {
        cells = fromValue(external, resolvedLength)
        syncInputs()
      }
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
    cells = next
    syncInputs()
    value = next.join('')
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
    const onReset = (event: Event) => queueMicrotask(() => {
      if (!active || event.defaultPrevented) return
      cells = fromValue(initialValue, resolvedLength)
      syncInputs()
      value = cells.join('')
    })
    form.addEventListener('reset', onReset)
    return () => { active = false; form.removeEventListener('reset', onReset) }
  })
</script>

<div
  bind:this={groupRef}
  class="input-otp"
  role="group"
  aria-label="One-time password"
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
      maxlength={1}
      pattern="[0-9]"
      autocomplete={i === 0 ? 'one-time-code' : 'off'}
      aria-label={`Digit ${i + 1} of ${resolvedLength}`}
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
