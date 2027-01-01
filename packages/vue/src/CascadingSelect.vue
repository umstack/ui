<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { CascadingSelectState, connectCascadingSelect, syncCascadingSelect } from '@umstack/core'
import type { CascadingSelectProps } from './cascading-select-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/cascading-select'

const props = defineProps<CascadingSelectProps>()
const emit = defineEmits<{
  'update:value': [value: string[]]
  valueChange: [value: string[]]
}>()

const id = `${useId()}-cascading-select`
const rootRef = ref<HTMLFieldSetElement | null>(null)
const version = ref(0)
const i18n = useI18n()
const state = new CascadingSelectState(id, { ...props, i18n: props.i18n ?? i18n.value })

const view = computed(() => {
  version.value
  state.sync({ ...props, i18n: props.i18n ?? i18n.value })
  return state.view
})

let disconnect = () => {}
const applyView = () => { if (rootRef.value) syncCascadingSelect(rootRef.value, view.value) }

onMounted(() => {
  applyView()
  disconnect = connectCascadingSelect(rootRef.value!, state, {
    onValueChange: value => {
      emit('update:value', value)
      emit('valueChange', value)
    },
    render: () => { version.value++ },
  })
})
onUpdated(applyView)
onUnmounted(() => disconnect())
</script>

<template>
  <fieldset
    ref="rootRef"
    class="cascading-select"
    :aria-label="view.groupLabel"
    :aria-labelledby="view.groupLabelledby"
    :aria-describedby="view.describedBy"
    :data-disabled="disabled ? 'true' : undefined"
    :data-readonly="readOnly ? 'true' : undefined"
    :data-required="required ? 'true' : undefined"
    :data-invalid="view.error ? 'true' : undefined"
  >
    <legend v-if="label" :id="`${id}-label`" class="cascading-select-label">{{ label }}</legend>
    <p v-if="description" :id="`${id}-description`" class="cascading-select-description">{{ description }}</p>
    <div class="cascading-select-levels">
      <div v-for="level in view.levels" :key="level.id" class="cascading-select-level" :data-status="level.status">
        <label :for="level.selectId" class="cascading-select-level-label">{{ level.label }}</label>
        <select
          :id="level.selectId"
          :name="level.hiddenValue === undefined ? level.name : undefined"
          class="cascading-select-control"
          :data-level-index="level.index"
          :value="level.value"
          :disabled="level.selectDisabled"
          :required="view.behavior === 'native' && level.required"
          :aria-required="view.behavior === 'aria' && level.required ? 'true' : undefined"
          :aria-busy="level.busy ? 'true' : undefined"
          :aria-invalid="level.error ? 'true' : undefined"
        >
          <option value="">{{ level.placeholder }}</option>
          <option v-for="opt in level.options" :key="opt.value" :value="opt.value" :disabled="opt.disabled">{{ opt.label }}</option>
        </select>
        <div v-if="level.error" class="cascading-select-level-error">
          <span class="cascading-select-level-error-text">{{ level.error }}</span>
          <button
            type="button"
            class="cascading-select-retry"
            :data-cascade-retry="level.index"
            :disabled="disabled || readOnly"
          >
            {{ level.retryLabel }}
          </button>
        </div>
        <span v-if="level.emptyText" class="cascading-select-empty">{{ level.emptyText }}</span>
        <input v-if="level.hiddenValue !== undefined" type="hidden" :name="level.name" :value="level.hiddenValue" />
      </div>
    </div>
    <p :id="`${id}-error`" class="cascading-select-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
    <p class="cascading-select-status" role="status">{{ view.status }}</p>
  </fieldset>
</template>
