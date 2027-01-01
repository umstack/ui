<script setup lang="ts">
import '@umstack/core/css/input-otp'
import type { SemanticColor, Size } from '@umstack/core/types'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useI18n } from './i18n.js'

const i18n = useI18n()

const model = defineModel<string>({ default: '' })

const props = withDefaults(defineProps<{
  color?: SemanticColor
  size?: Size
  length?: number
  name?: string
  disabled?: boolean
  readOnly?: boolean
}>(), {
  length: 6,
})

const emit = defineEmits<{
  complete: [value: string]
}>()

const resolvedLength = computed(() =>
  Number.isFinite(props.length) ? Math.max(1, Math.floor(props.length)) : 6,
)

function fromValue(value: string, len: number): string[] {
  const digits = value.replace(/\D/g, '').slice(0, len)
  return Array.from({ length: len }, (_, i) => digits[i] ?? '')
}

const initialValue = model.value || ''
const cells = ref<string[]>(fromValue(initialValue, resolvedLength.value))
const joinedValue = computed(() => cells.value.join(''))
let lastCompleted: string | null = joinedValue.value.length === resolvedLength.value ? joinedValue.value : null
const inputRefs: Array<HTMLInputElement | undefined> = []
const groupRef = ref<HTMLDivElement | null>(null)

function syncInputs() {
  for (let i = 0; i < resolvedLength.value; i++) {
    const input = inputRefs[i]
    if (input) input.value = cells.value[i] ?? ''
  }
}

watch(model, (val) => {
  const next = val || ''
  if (next !== joinedValue.value) {
    cells.value = fromValue(next, resolvedLength.value)
    syncInputs()
  }
  const current = joinedValue.value
  if (current.length < resolvedLength.value) {
    lastCompleted = null
  } else {
    lastCompleted = current
  }
})

watch(resolvedLength, (len) => {
  cells.value = Array.from({ length: len }, (_, i) => cells.value[i] ?? '')
  inputRefs.length = len
  if (joinedValue.value.length < len) lastCompleted = null
})

function setRef(el: unknown, i: number) {
  inputRefs[i] = el instanceof HTMLInputElement ? el : undefined
}

function commit(next: string[]) {
  if (props.disabled || props.readOnly) return
  const nextJoined = next.join('')
  cells.value = next
  syncInputs()
  model.value = nextJoined
  if (nextJoined.length === resolvedLength.value) {
    if (lastCompleted !== nextJoined) {
      lastCompleted = nextJoined
      emit('complete', nextJoined)
    }
  } else {
    lastCompleted = null
  }
}

function onInput(index: number, event: Event) {
  const target = event.target as HTMLInputElement
  if (props.disabled || props.readOnly) {
    syncInputs()
    return
  }
  const digit = target.value
  if (digit && !/^\d+$/.test(digit)) {
    target.value = cells.value[index] ?? ''
    return
  }

  const next = [...cells.value]
  if (digit) {
    for (let offset = 0; offset < digit.length && index + offset < resolvedLength.value; offset++) {
      next[index + offset] = digit[offset]!
    }
  } else {
    next[index] = ''
  }
  commit(next)

  if (digit) {
    inputRefs[Math.min(index + digit.length, resolvedLength.value - 1)]?.focus()
  }
}

function onKeydown(index: number, event: KeyboardEvent) {
  if (props.disabled) return
  if (event.key === 'Backspace') {
    if (props.readOnly) return
    const target = cells.value[index] || index === 0 ? index : index - 1
    const next = [...cells.value]
    next[target] = ''
    event.preventDefault()
    commit(next)
    inputRefs[target]?.focus()
  } else if (event.key === 'ArrowLeft' && index > 0) {
    // rtl: codes are laid out left to right on every page, so arrows stay physical.
    event.preventDefault()
    inputRefs[index - 1]?.focus()
  } else if (event.key === 'ArrowRight' && index < resolvedLength.value - 1) {
    event.preventDefault()
    inputRefs[index + 1]?.focus()
  }
}

function onPaste(event: ClipboardEvent) {
  event.preventDefault()
  if (props.disabled || props.readOnly) return
  const data = event.clipboardData?.getData('text') || ''
  const digits = data.replace(/\D/g, '').slice(0, resolvedLength.value)
  // Pasted text without digits must not erase the code already entered.
  if (!digits) return
  commit(fromValue(digits, resolvedLength.value))
  const focusIndex = Math.min(digits.length, resolvedLength.value - 1)
  inputRefs[focusIndex]?.focus()
}

function onFocus(event: FocusEvent) {
  ;(event.target as HTMLInputElement).select()
}

let cleanup = () => {}
onMounted(() => {
  const form = groupRef.value?.closest('form')
  if (!form) return
  let active = true
  // Wait for later listeners, which may cancel, and for the browser's own reset.
  const onReset = (event: Event) => setTimeout(() => {
    if (!active || event.defaultPrevented) return
    const resetCells = fromValue(initialValue, resolvedLength.value)
    const resetJoined = resetCells.join('')
    lastCompleted = resetJoined.length === resolvedLength.value ? resetJoined : null
    cells.value = resetCells
    syncInputs()
    model.value = resetJoined
  })
  form.addEventListener('reset', onReset)
  cleanup = () => { active = false; form.removeEventListener('reset', onReset) }
})
onUnmounted(() => cleanup())
</script>

<template>
  <div
    ref="groupRef"
    class="input-otp"
    role="group"
    :aria-label="i18n.t('inputOtp.label', 'One-time password')"
    :data-color="color"
    :data-size="size"
    :data-disabled="disabled ? 'true' : undefined"
    :data-readonly="readOnly ? 'true' : undefined"
  >
    <input
      v-for="(cell, i) in cells"
      :key="i"
      :ref="(el) => setRef(el, i)"
      class="input-otp-cell"
      type="text"
      inputmode="numeric"
      :maxlength="i === 0 ? resolvedLength : 1"
      pattern="[0-9]"
      :autocomplete="i === 0 ? 'one-time-code' : 'off'"
      :aria-label="i18n.t('inputOtp.digit', 'Digit {index} of {length}', { index: i + 1, length: resolvedLength })"
      :value="cell"
      :disabled="disabled || undefined"
      :readonly="readOnly || undefined"
      @input="onInput(i, $event)"
      @keydown="onKeydown(i, $event)"
      @paste="onPaste"
      @focus="onFocus"
    />
    <input
      v-if="name"
      type="hidden"
      :name="name"
      :value="joinedValue"
      :disabled="disabled || undefined"
    />
  </div>
</template>
