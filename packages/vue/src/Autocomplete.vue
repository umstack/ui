<script setup lang="ts">
import '@umstack/core/css/autocomplete'
import { computed, onMounted, ref, toRaw, useId, watch } from 'vue'
import { mergeAriaIds, xIcon } from '@umstack/core'
import type { InputVariant, SemanticColor, Size, Radius, LabelPlacement, AutocompleteItem } from '@umstack/core'

const props = withDefaults(defineProps<{
  ariaLabel?: string
  ariaLabelledby?: string
  ariaDescribedby?: string
  variant?: InputVariant
  color?: SemanticColor
  size?: Size
  radius?: Radius
  labelPlacement?: LabelPlacement
  name?: string
  label?: string
  placeholder?: string
  description?: string
  errorMessage?: string
  defaultValue?: string
  items?: AutocompleteItem[]
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  clearable?: boolean
  emptyContent?: string
}>(), {
  labelPlacement: 'outside',
  items: () => [],
  emptyContent: 'No results found',
})

const inputValue = defineModel<string>('value', { default: '' })
const emit = defineEmits<{
  selectionChange: [value: string, label: string]
  inputChange: [value: string]
}>()

const autoId = useId()
const inputId = `autocomplete-input-${autoId}`
const helperId = `autocomplete-helper-${autoId}`
const listboxId = `autocomplete-listbox-${autoId}`
const anchorName = `--autocomplete-anchor-${autoId}`

const wrapperRef = ref<HTMLElement | null>(null)
const inputRef = ref<HTMLInputElement | null>(null)
const listboxRef = ref<HTMLElement | null>(null)
const itemsRef = ref<HTMLElement | null>(null)
const isOpen = ref(false)
const selectedValue = ref('')
let activeIndex = -1
let activeOptionEl: HTMLElement | null = null

// Lazily normalized labels keyed to the current raw items array + length so
// initial mount with an empty query pays zero normalization overhead and
// subsequent keystrokes reuse normalized labels without re-lowercasing.
let cachedRawItems: AutocompleteItem[] | undefined
let cachedLength = -1
let cachedLabels: string[] = []

function getLowerLabels(raw: AutocompleteItem[]): string[] {
  if (cachedRawItems === raw && cachedLength === raw.length) return cachedLabels
  const len = raw.length
  const labels = new Array<string>(len)
  for (let i = 0; i < len; i++) {
    labels[i] = raw[i]!.label.toLowerCase()
  }
  cachedRawItems = raw
  cachedLength = len
  cachedLabels = labels
  return labels
}

// Initialize from defaultValue
onMounted(() => {
  if (props.defaultValue && !inputValue.value) {
    inputValue.value = props.defaultValue
  }
})

const filteredItems = computed(() => {
  void props.items.length
  const raw = toRaw(props.items)
  const rawQuery = inputValue.value
  if (!rawQuery) return raw
  const query = rawQuery.toLowerCase()
  const labels = getLowerLabels(raw)
  const result: AutocompleteItem[] = []
  for (let i = 0; i < raw.length; i++) {
    if (labels[i]!.includes(query)) result.push(raw[i]!)
  }
  return result
})

const isInvalid = computed(() => props.errorMessage != null && props.errorMessage !== '')
const isInside = computed(() => props.labelPlacement === 'inside')
const describedBy = computed(() =>
  mergeAriaIds(props.ariaDescribedby, (props.errorMessage || props.description) ? helperId : undefined),
)

// Imperatively update active option + aria-activedescendant in O(1) so
// ArrowDown/ArrowUp never re-diff thousands of option VNodes.
function setActiveIndex(next: number) {
  if (activeIndex === next) return
  if (activeOptionEl) {
    activeOptionEl.removeAttribute('data-active')
    activeOptionEl = null
  }
  activeIndex = next
  const input = inputRef.value
  if (next >= 0) {
    const el = itemsRef.value?.children[next] as HTMLElement | undefined
    if (el) {
      el.setAttribute('data-active', 'true')
      activeOptionEl = el
    }
    input?.setAttribute('aria-activedescendant', `${listboxId}-option-${next}`)
  } else {
    input?.removeAttribute('aria-activedescendant')
  }
}

watch(filteredItems, () => {
  setActiveIndex(-1)
})

function syncPopover(show: boolean) {
  const el = listboxRef.value
  if (!el) return
  try {
    if (show && !el.matches(':popover-open')) el.showPopover()
    else if (!show && el.matches(':popover-open')) el.hidePopover()
  } catch {}
}

function open() {
  if (isOpen.value) return
  isOpen.value = true
  setActiveIndex(-1)
  syncPopover(true)
}

function close() {
  if (!isOpen.value) return
  isOpen.value = false
  setActiveIndex(-1)
  syncPopover(false)
}

function toggleFromButton() {
  if (props.disabled || props.readOnly) return
  const shouldOpen = !isOpen.value
  inputRef.value?.focus({ preventScroll: true })
  if (shouldOpen) open()
  else close()
}

function selectItem(index: number) {
  if (props.disabled || props.readOnly) return
  const item = filteredItems.value[index]
  if (!item || item.disabled) return
  inputValue.value = item.label
  selectedValue.value = item.value
  emit('selectionChange', item.value, item.label)
  emit('inputChange', item.label)
  inputRef.value?.focus({ preventScroll: true })
  close()
}

function handleItemsMousedown(e: MouseEvent) {
  if ((e.target as Element | null)?.closest('.autocomplete-item')) {
    e.preventDefault()
  }
}

function handleItemsClick(e: MouseEvent) {
  const option = (e.target as Element | null)?.closest<HTMLElement>('.autocomplete-item')
  if (!option) return
  const index = Number(option.dataset.index)
  if (!Number.isNaN(index)) selectItem(index)
}

function clearInput() {
  inputValue.value = ''
  selectedValue.value = ''
  emit('inputChange', '')
  inputRef.value?.focus()
}

function handleFocus() {
  if (props.disabled || props.readOnly) return
  open()
}

function handleInput(e: Event) {
  const query = (e.target as HTMLInputElement).value
  inputValue.value = query
  selectedValue.value = ''
  setActiveIndex(-1)
  if (!isOpen.value) isOpen.value = true
  syncPopover(true)
  emit('inputChange', query)
}

function handleFocusOut() {
  requestAnimationFrame(() => {
    if (wrapperRef.value && !wrapperRef.value.contains(document.activeElement)) {
      close()
    }
  })
}

function handleKeyDown(e: KeyboardEvent) {
  const items = filteredItems.value
  switch (e.key) {
    case 'ArrowDown':
      e.preventDefault()
      if (!isOpen.value) { open(); return }
      if (items.length === 0) return
      setActiveIndex(Math.min(activeIndex + 1, items.length - 1))
      break
    case 'ArrowUp':
      e.preventDefault()
      if (!isOpen.value || items.length === 0) return
      setActiveIndex(Math.max(activeIndex - 1, 0))
      break
    case 'Enter':
      if (activeIndex >= 0 && items[activeIndex]) {
        e.preventDefault()
        selectItem(activeIndex)
      }
      break
    case 'Escape':
      if (isOpen.value) { e.preventDefault(); close() }
      break
  }
}
</script>

<template>
  <div
    ref="wrapperRef"
    class="autocomplete-wrapper"
    :data-variant="variant"
    :data-color="color"
    :data-size="size"
    :data-radius="radius"
    :data-label-placement="labelPlacement"
    :data-disabled="disabled ? 'true' : undefined"
    :data-readonly="readOnly ? 'true' : undefined"
    :data-required="required ? 'true' : undefined"
    :data-invalid="isInvalid ? 'true' : undefined"
    :data-has-value="inputValue ? 'true' : undefined"
    @focusout="handleFocusOut"
  >
    <label v-if="label && !isInside" class="autocomplete-label" :for="inputId">{{ label }}</label>
    <div class="autocomplete-main-wrapper">
      <div
        class="autocomplete-input-wrapper"
        :style="{ anchorName }"
      >
        <label v-if="label && isInside" class="autocomplete-label" :for="inputId">{{ label }}</label>
        <div class="autocomplete-control-row">
          <div class="autocomplete-inner-wrapper">
            <slot name="startContent" />
            <input
              :id="inputId"
              ref="inputRef"
              class="autocomplete-input"
              type="text"
              :name="name"
              :value="inputValue"
              :placeholder="placeholder"
              :disabled="disabled"
              :readonly="readOnly"
              :required="required"
              :aria-label="ariaLabel"
              :aria-labelledby="ariaLabelledby"
              :aria-describedby="describedBy"
              role="combobox"
              aria-autocomplete="list"
              :aria-expanded="isOpen"
              aria-haspopup="listbox"
              :aria-controls="listboxId"
              :aria-invalid="isInvalid || undefined"
              autocomplete="off"
              @focus="handleFocus"
              @input="handleInput"
              @keydown="handleKeyDown"
            />
            <slot name="endContent" />
          </div>
          <span
            v-if="clearable && !disabled && !readOnly"
            class="autocomplete-clear"
            @mousedown.prevent.stop
            @click.stop="clearInput"
          >
            <button type="button" class="autocomplete-clear-btn" aria-label="Clear input" tabindex="-1">
              <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path :d="xIcon" />
              </svg>
            </button>
          </span>
          <button
            v-if="!readOnly"
            type="button"
            class="autocomplete-icon"
            aria-label="Toggle suggestions"
            aria-haspopup="listbox"
            :aria-expanded="isOpen"
            :aria-controls="listboxId"
            :disabled="disabled"
            @mousedown.prevent
            @click="toggleFromButton"
          >
            <svg viewBox="0 0 16 16" fill="currentColor" width="1em" height="1em" aria-hidden="true">
              <path d="M4.22 6.22a.75.75 0 0 1 1.06 0L8 8.94l2.72-2.72a.75.75 0 1 1 1.06 1.06l-3.25 3.25a.75.75 0 0 1-1.06 0L4.22 7.28a.75.75 0 0 1 0-1.06Z" />
            </svg>
          </button>
        </div>
      </div>
      <div
        ref="listboxRef"
        :id="listboxId"
        class="autocomplete-listbox"
        popover="manual"
        role="listbox"
        :style="{ positionAnchor: anchorName }"
      >
        <div
          v-if="filteredItems.length > 0"
          ref="itemsRef"
          class="autocomplete-items"
          @mousedown="handleItemsMousedown"
          @click="handleItemsClick"
        >
          <div
            v-for="(item, index) in filteredItems"
            :key="item.value"
            class="autocomplete-item"
            role="option"
            :id="`${listboxId}-option-${index}`"
            :data-index="index"
            :data-value="item.value"
            :data-disabled="item.disabled ? 'true' : undefined"
            :data-selected="selectedValue === item.value ? 'true' : undefined"
            :aria-selected="selectedValue === item.value || undefined"
          >
            <span class="autocomplete-item-content">
              {{ item.label }}
              <span v-if="item.description" class="autocomplete-item-description">
                {{ item.description }}
              </span>
            </span>
          </div>
        </div>
        <div v-else class="autocomplete-empty">{{ emptyContent }}</div>
      </div>
      <div v-if="errorMessage || description" :id="helperId" class="autocomplete-helper">
        <span v-if="errorMessage" class="autocomplete-error">{{ errorMessage }}</span>
        <span v-else-if="description" class="autocomplete-description">{{ description }}</span>
      </div>
    </div>
  </div>
</template>
