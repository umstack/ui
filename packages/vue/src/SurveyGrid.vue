<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { connectSurveyGrid, SurveyGridState, syncSurveyGrid } from '@umstack/core'
import type { SurveyGridProps } from './survey-grid-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/survey-grid'

const props = defineProps<SurveyGridProps>()
const emit = defineEmits<{
  'update:value': [value: Record<string, string>]
  valueChange: [value: Record<string, string>]
}>()

const id = `${useId()}-survey-grid`
const rootRef = ref<HTMLFieldSetElement | null>(null)
const version = ref(0)
const i18n = useI18n()
const state = new SurveyGridState(id, { ...props, i18n: props.i18n ?? i18n.value })

const view = computed(() => {
  version.value
  state.sync({ ...props, i18n: props.i18n ?? i18n.value })
  return state.view
})

let disconnect = () => {}
const applyView = () => { if (rootRef.value) syncSurveyGrid(rootRef.value, view.value) }

onMounted(() => {
  applyView()
  disconnect = connectSurveyGrid(rootRef.value!, state, {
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
    class="survey-grid"
    :aria-label="view.groupLabel"
    :aria-labelledby="view.groupLabelledby"
    :aria-describedby="view.describedBy"
    :data-disabled="disabled ? 'true' : undefined"
    :data-readonly="readOnly ? 'true' : undefined"
    :data-required="required ? 'true' : undefined"
    :data-invalid="view.error ? 'true' : undefined"
  >
    <legend v-if="label" :id="`${id}-label`" class="survey-grid-label">{{ label }}</legend>
    <p v-if="description" :id="`${id}-description`" class="survey-grid-description">{{ description }}</p>
    <table class="survey-grid-table">
      <thead class="survey-grid-head">
        <tr>
          <th scope="col">{{ view.questionColumnLabel }}</th>
          <th v-for="opt in view.scale" :key="opt.value" scope="col">{{ opt.label }}</th>
        </tr>
      </thead>
      <tbody class="survey-grid-body">
        <tr v-for="row in view.rows" :key="row.id" class="survey-grid-row" :data-question-row="row.id">
          <th scope="row" class="survey-grid-question">
            {{ row.label }}
            <span v-if="row.description" class="survey-grid-question-desc">{{ row.description }}</span>
          </th>
          <td v-for="cell in row.cells" :key="cell.value" class="survey-grid-cell">
            <label :for="cell.id" class="survey-grid-choice">
              <input
                :id="cell.id"
                type="radio"
                :name="cell.inputName"
                :value="cell.value"
                class="survey-grid-radio"
                :data-question-id="cell.questionId"
                :checked="cell.checked"
                :disabled="cell.disabled"
                :required="view.behavior === 'native' && cell.required"
                :aria-label="cell.ariaLabel"
              />
              <span class="survey-grid-mobile-label">{{ cell.scaleLabel }}</span>
            </label>
          </td>
        </tr>
      </tbody>
    </table>
    <p :id="`${id}-error`" class="survey-grid-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
    <p class="survey-grid-status" role="status">{{ view.status }}</p>
  </fieldset>
</template>
