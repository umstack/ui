<script setup lang="ts">
import '@umstack/core/css/date-picker'
import { ref, computed, onMounted, onUnmounted, useId } from 'vue'
import {
  addDatePickerMonths,
  connectDatePickerField,
  datePickerKeyAction,
  formatDatePickerValue,
  getDatePickerDays,
  getDatePickerMonthTitle,
  getDatePickerWeekdayLabels,
  getMonthStart,
  mergeAriaIds,
  parseDatePickerValue,
  xIcon,
} from '@umstack/core'
import type { InputVariant, SemanticColor, Size, Radius, LabelPlacement } from '@umstack/core'
import { useI18n } from './i18n.js'

const i18n = useI18n()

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
  defaultValue?: string
  min?: string
  max?: string
  placeholder?: string
  label?: string
  description?: string
  errorMessage?: string
  disabled?: boolean
  required?: boolean
  clearable?: boolean
  fullWidth?: boolean
  locale?: string
}>(), {
  labelPlacement: 'outside',
})

const value = defineModel<string>('value', { default: '' })
const emit = defineEmits<{
  valueChange: [value: string]
}>()

const autoId = useId()
const inputId = `date-picker-input-${autoId}`
const helperId = `date-picker-helper-${autoId}`
const popoverId = `date-picker-popover-${autoId}`
const anchorName = `--date-picker-anchor-${autoId}`

const wrapperRef = ref<HTMLElement | null>(null)
const popoverRef = ref<HTMLElement | null>(null)
const inputRef = ref<HTMLInputElement | null>(null)
const isOpen = ref(false)

const displayedMonth = ref(getMonthStart(parseDatePickerValue(value.value) ?? new Date()))

// Initialize from defaultValue
if (props.defaultValue && !value.value) {
  value.value = props.defaultValue
}
const startValue = value.value || props.defaultValue || ''

const selectedDate = computed(() => parseDatePickerValue(value.value))
const minDate = computed(() => parseDatePickerValue(props.min))
const maxDate = computed(() => parseDatePickerValue(props.max))
const showRequired = ref(false)
const error = computed(() => props.errorMessage
  || (showRequired.value && props.required && !props.disabled && !value.value ? i18n.value.t('date.required', 'Please select a date.') : ''))
const isInside = computed(() => props.labelPlacement === 'inside')
const resolvedLocale = computed(() => props.locale ?? i18n.value.locale)
const weekdayLabels = computed(() => isOpen.value ? getDatePickerWeekdayLabels(resolvedLocale.value) : [])
const calendarDays = computed(() => isOpen.value ? getDatePickerDays(displayedMonth.value, selectedDate.value, minDate.value, maxDate.value, resolvedLocale.value) : [])

let disconnect = () => {}
onMounted(() => {
  if (!wrapperRef.value) return
  disconnect = connectDatePickerField(wrapperRef.value, {
    invalid: () => { showRequired.value = true },
    reset: () => {
      showRequired.value = false
      value.value = startValue
      return startValue
    },
  })
})
onUnmounted(() => disconnect())

function syncPopover(show: boolean) {
  const el = popoverRef.value
  if (!el) return
  try {
    if (show && !el.matches(':popover-open')) el.showPopover()
    else if (!show && el.matches(':popover-open')) el.hidePopover()
  } catch {}
}

function toggleOpen() {
  if (props.disabled) return
  if (isOpen.value) {
    isOpen.value = false
    syncPopover(false)
  } else {
    const p = parseDatePickerValue(value.value)
    displayedMonth.value = getMonthStart(p ?? new Date())
    isOpen.value = true
    syncPopover(true)
  }
}

function handleKeydown(event: KeyboardEvent) {
  const action = datePickerKeyAction(event, isOpen.value)
  if (action) toggleOpen()
  if (action === 'close') inputRef.value?.focus({ preventScroll: true })
}

function selectDate(date: Date) {
  const val = formatDatePickerValue(date)
  value.value = val
  displayedMonth.value = getMonthStart(date)
  isOpen.value = false
  syncPopover(false)
  inputRef.value?.focus({ preventScroll: true })
  emit('valueChange', val)
}

function clearDate() {
  value.value = ''
  isOpen.value = false
  syncPopover(false)
  emit('valueChange', '')
}

function handleFocusOut() {
  requestAnimationFrame(() => {
    if (wrapperRef.value && !wrapperRef.value.contains(document.activeElement)) {
      isOpen.value = false
      syncPopover(false)
    }
  })
}

function prevMonth() { displayedMonth.value = addDatePickerMonths(displayedMonth.value, -1) }
function nextMonth() { displayedMonth.value = addDatePickerMonths(displayedMonth.value, 1) }
</script>

<template>
  <div
    ref="wrapperRef"
    class="date-picker-wrapper"
    :data-variant="variant"
    :data-color="color"
    :data-size="size"
    :data-radius="radius"
    :data-label-placement="labelPlacement"
    :data-open="isOpen ? 'true' : undefined"
    :data-disabled="disabled ? 'true' : undefined"
    :data-required="required ? 'true' : undefined"
    :data-invalid="error ? 'true' : undefined"
    :data-has-value="value ? 'true' : undefined"
    :data-full-width="fullWidth ? 'true' : undefined"
    @focusout="handleFocusOut"
    @keydown="handleKeydown"
  >
    <label v-if="label && !isInside" class="date-picker-label" :for="inputId">{{ label }}</label>
    <div class="date-picker-main-wrapper">
      <div class="date-picker-field-wrapper" :style="{ anchorName }">
        <label v-if="label && isInside" class="date-picker-label" :for="inputId">{{ label }}</label>
        <div class="date-picker-field">
          <input type="hidden" :name="name" :value="value" />
          <input
            :id="inputId"
            ref="inputRef"
            class="date-picker-input"
            type="text"
            :value="value"
            :placeholder="placeholder ?? i18n.t('date.placeholderIso', 'YYYY-MM-DD')"
            :disabled="disabled"
            readonly
            :required="required"
            autocomplete="off"
            :aria-label="ariaLabel"
            :aria-labelledby="ariaLabelledby"
            :aria-describedby="mergeAriaIds(ariaDescribedby, (error || description) ? helperId : undefined)"
            :aria-invalid="error ? 'true' : undefined"
            @click="toggleOpen"
          />
          <span v-if="clearable && !disabled" data-slot="clearButton">
            <button
              type="button"
              class="date-picker-clear-btn"
              :aria-label="i18n.t('date.clear', 'Clear date')"
              tabindex="-1"
              @mousedown.prevent.stop
              @click.stop="clearDate"
            >
              <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path :d="xIcon" />
              </svg>
            </button>
          </span>
          <button
            type="button"
            class="date-picker-selector-button"
            :aria-label="i18n.t('date.openCalendar', 'Open calendar')"
            :aria-controls="popoverId"
            :aria-expanded="isOpen"
            aria-haspopup="dialog"
            tabindex="-1"
            :disabled="disabled"
            @click="toggleOpen"
          >
            <svg aria-hidden="true" class="date-picker-selector-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
          </button>
        </div>
      </div>
      <input v-if="required" type="text" class="date-picker-proxy" tabindex="-1" aria-hidden="true" autocomplete="off" :value="value" :disabled="disabled" required />

      <div
        ref="popoverRef"
        :id="popoverId"
        class="date-picker-popover"
        :dir="i18n.hasProvider ? i18n.direction : undefined"
        popover="manual"
        role="dialog"
        :aria-label="label ? i18n.t('date.calendarWithLabel', '{label} calendar', { label }) : i18n.t('calendar.label', 'Calendar')"
        :style="{ positionAnchor: anchorName }"
      >
        <div class="date-picker-calendar">
          <div class="date-picker-calendar-content">
            <div class="date-picker-calendar-header">
              <div class="date-picker-calendar-title">{{ getDatePickerMonthTitle(displayedMonth, resolvedLocale) }}</div>
              <div class="date-picker-calendar-nav">
                <button type="button" class="date-picker-calendar-nav-button" :aria-label="i18n.t('calendar.previousMonth', 'Previous month')" @click="prevMonth">&#8249;</button>
                <button type="button" class="date-picker-calendar-nav-button" :aria-label="i18n.t('calendar.nextMonth', 'Next month')" @click="nextMonth">&#8250;</button>
              </div>
            </div>
            <div class="date-picker-calendar-grid">
              <div v-for="(wd, i) in weekdayLabels" :key="`wd-${i}`" class="date-picker-calendar-weekday">{{ wd }}</div>
              <button
                v-for="day in calendarDays"
                :key="day.key"
                type="button"
                class="date-picker-calendar-day"
                :data-selected="day.selected ? 'true' : undefined"
                :data-today="day.today ? 'true' : undefined"
                :data-outside="day.outside ? 'true' : undefined"
                :data-disabled="day.disabled ? 'true' : undefined"
                :disabled="day.disabled || disabled"
                :aria-label="day.key"
                @click="selectDate(day.date)"
              >
                {{ day.label }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div v-if="required || error || description" :id="helperId" class="date-picker-helper">
        <span v-if="required || error" class="date-picker-error" aria-live="polite" :hidden="!error">{{ error }}</span>
        <span v-if="!error && description" class="date-picker-description">{{ description }}</span>
      </div>
    </div>
  </div>
</template>
