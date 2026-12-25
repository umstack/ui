<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { connectRepeatRule, RepeatRuleState, syncRepeatRule } from '@umstack/core'
import type { RepeatRuleProps } from './date-fields-types.js'
import '@umstack/core/css/repeat-rule'

const props = withDefaults(defineProps<RepeatRuleProps>(), { color: 'primary' })
const emit = defineEmits<{
  'update:value': [value: string]
  valueChange: [value: string]
}>()

const id = `${useId()}-repeat-rule`
const rootRef = ref<HTMLDivElement | null>(null)
const version = ref(0)
const state = new RepeatRuleState(id, { ...props })

const view = computed(() => {
  version.value
  state.sync({ ...props })
  return state.view
})

let disconnect = () => {}
const applyView = () => { if (rootRef.value) syncRepeatRule(rootRef.value, view.value) }

onMounted(() => {
  applyView()
  disconnect = connectRepeatRule(rootRef.value!, state, {
    onValueChange: value => { emit('update:value', value); emit('valueChange', value) },
    render: () => { version.value++ },
  })
})
onUpdated(applyView)
onUnmounted(() => disconnect())
</script>

<template>
  <div
    ref="rootRef"
    class="repeat-rule"
    role="group"
    :aria-label="view.groupLabel"
    :aria-labelledby="ariaLabelledby"
    :aria-describedby="view.describedBy"
    :aria-disabled="disabled ? 'true' : undefined"
    :data-color="color"
    :data-disabled="disabled ? 'true' : undefined"
    :data-invalid="view.error ? 'true' : undefined"
  >
    <span v-if="label" class="repeat-rule-label">{{ label }}</span>
    <div class="repeat-rule-row">
      <select class="repeat-rule-select" data-rr-field="freq" :aria-label="view.frequencyLabel" :value="view.spec.freq" :disabled="view.locked">
        <option v-for="item in view.frequencies" :key="item.value" :value="item.value">{{ item.label }}</option>
      </select>
      <input type="number" class="repeat-rule-input" data-rr-field="interval" :aria-label="view.intervalLabel" min="1" max="999" :value="String(view.spec.interval)" :disabled="disabled" :readonly="readOnly" />
    </div>

    <div v-if="view.spec.freq === 'WEEKLY'" class="repeat-rule-weekdays" role="group" :aria-label="view.weekdaysLabel">
      <button v-for="wd in view.weekdays" :key="wd.code" type="button" class="repeat-rule-weekday" :data-rr-weekday="wd.code" :aria-label="wd.long" :aria-pressed="wd.selected ? 'true' : 'false'" :disabled="view.locked">
        {{ wd.short }}
      </button>
    </div>

    <div v-if="view.spec.freq === 'MONTHLY'" class="repeat-rule-row">
      <select class="repeat-rule-select" data-rr-field="monthlyMode" :aria-label="view.monthlyModeLabel" :value="view.spec.monthlyMode ?? 'monthday'" :disabled="view.locked">
        <option v-for="item in view.monthlyModes" :key="item.value" :value="item.value">{{ item.label }}</option>
      </select>
      <select v-if="view.spec.monthlyMode !== 'weekday'" class="repeat-rule-select" data-rr-field="byMonthDay" :aria-label="view.dayOfMonthLabel" :value="String(view.spec.byMonthDay ?? 1)" :disabled="view.locked">
        <option v-for="item in view.monthDays" :key="item.value" :value="String(item.value)">{{ item.label }}</option>
      </select>
      <template v-else>
        <select class="repeat-rule-select" data-rr-field="monthlyOrdinal" :aria-label="view.ordinalLabel" :value="String(view.spec.monthlyOrdinal ?? 1)" :disabled="view.locked">
          <option v-for="item in view.ordinals" :key="item.value" :value="String(item.value)">{{ item.label }}</option>
        </select>
        <select class="repeat-rule-select" data-rr-field="monthlyWeekday" :aria-label="view.weekdayLabel" :value="view.spec.monthlyWeekday ?? 'MO'" :disabled="view.locked">
          <option v-for="wd in view.weekdays" :key="wd.code" :value="wd.code">{{ wd.long }}</option>
        </select>
      </template>
    </div>

    <div v-if="view.spec.freq === 'YEARLY'" class="repeat-rule-row">
      <select class="repeat-rule-select" data-rr-field="byMonth" :aria-label="view.monthLabel" :value="String(view.spec.byMonth ?? 1)" :disabled="view.locked">
        <option v-for="item in view.months" :key="item.value" :value="String(item.value)">{{ item.label }}</option>
      </select>
      <select class="repeat-rule-select" data-rr-field="byMonthDay" :aria-label="view.dayOfMonthLabel" :value="String(view.spec.byMonthDay ?? 1)" :disabled="view.locked">
        <option v-for="item in view.monthDays" :key="item.value" :value="String(item.value)">{{ item.label }}</option>
      </select>
    </div>

    <div class="repeat-rule-row">
      <select class="repeat-rule-select" data-rr-field="endMode" :aria-label="view.endsLabel" :value="view.spec.endMode" :disabled="view.locked">
        <option v-for="item in view.endModes" :key="item.value" :value="item.value">{{ item.label }}</option>
      </select>
      <input v-if="view.spec.endMode === 'until'" type="date" class="repeat-rule-input" data-rr-field="until" :aria-label="view.untilDateLabel" :min="view.minUntil" :max="view.maxUntil" :value="view.spec.until ?? ''" :disabled="disabled" :readonly="readOnly" />
      <input v-if="view.spec.endMode === 'count'" type="number" class="repeat-rule-input" data-rr-field="count" :aria-label="view.occurrencesLabel" min="1" max="9999" :value="String(view.spec.count ?? 5)" :disabled="disabled" :readonly="readOnly" />
    </div>

    <p v-if="view.sentence" class="repeat-rule-summary" aria-live="polite">{{ view.sentence }}</p>

    <div class="repeat-rule-preview-box">
      <p class="repeat-rule-preview-heading">{{ view.previewHeading }}</p>
      <ol v-if="view.preview.length" class="repeat-rule-preview">
        <li v-for="item in view.preview" :key="item.value" class="repeat-rule-preview-item" :data-unavailable="item.unavailable ? 'true' : undefined">
          <time :datetime="item.value">{{ item.text }}</time>
          <span v-if="item.unavailable" class="repeat-rule-preview-badge">{{ view.unavailableBadge }}</span>
        </li>
      </ol>
      <p v-else class="repeat-rule-preview-empty">{{ view.previewEmpty }}</p>
    </div>

    <div class="repeat-rule-helper">
      <p v-if="description" :id="`${id}-description`" class="repeat-rule-description">{{ description }}</p>
      <p :id="`${id}-error`" class="repeat-rule-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
    </div>
    <p class="repeat-rule-status" role="status">{{ view.status }}</p>
    <input type="hidden" class="repeat-rule-value" :name="name" :value="view.value" :disabled="disabled" />
    <input type="text" class="repeat-rule-proxy" tabindex="-1" aria-hidden="true" :value="view.value" :disabled="disabled" :required="view.behavior === 'native' && required && !readOnly" />
  </div>
</template>
