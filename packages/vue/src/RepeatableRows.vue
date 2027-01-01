<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { connectRepeatableRows, RepeatableRowsState, syncRepeatableRows } from '@umstack/core'
import type { RepeatableRowValues, RepeatableRowView } from '@umstack/core'
import type { RepeatableRowsProps } from './repeatable-rows-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/repeatable-rows'

const props = withDefaults(defineProps<RepeatableRowsProps>(), {
  allowDuplicate: true,
  allowReorder: true,
})
const emit = defineEmits<{
  'update:value': [value: RepeatableRowValues[]]
  valueChange: [value: RepeatableRowValues[]]
}>()
defineSlots<{
  /** Content of each row instead of the controls made from `fields`. Bind `repeatableControl(row, name)` to its controls. */
  row?: (props: { row: RepeatableRowView }) => unknown
}>()

const id = `${useId()}-repeatable-rows`
const rootRef = ref<HTMLFieldSetElement | null>(null)
const version = ref(0)
const i18n = useI18n()
const state = new RepeatableRowsState(id, { ...props, i18n: props.i18n ?? i18n.value })

const view = computed(() => {
  version.value
  state.sync({ ...props, i18n: props.i18n ?? i18n.value })
  return state.view
})

let disconnect = () => {}
const applyView = () => { if (rootRef.value) syncRepeatableRows(rootRef.value, view.value) }

onMounted(() => {
  applyView()
  disconnect = connectRepeatableRows(rootRef.value!, state, {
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
    class="repeatable-rows"
    :aria-label="view.groupLabel"
    :aria-labelledby="view.groupLabelledby"
    :aria-describedby="view.describedBy"
    :data-disabled="disabled ? 'true' : undefined"
    :data-readonly="readOnly ? 'true' : undefined"
    :data-required="required ? 'true' : undefined"
    :data-invalid="view.error ? 'true' : undefined"
  >
    <legend v-if="label" :id="`${id}-label`" class="repeatable-rows-label">{{ label }}</legend>
    <p v-if="description" :id="`${id}-description`" class="repeatable-rows-description">{{ description }}</p>
    <div class="repeatable-rows-list">
      <p v-if="view.rows.length === 0" class="repeatable-rows-empty">{{ view.emptyText }}</p>
      <div v-for="row in view.rows" v-else :key="row.key" class="repeatable-row" role="group" :aria-labelledby="row.labelId" :data-row-key="row.key" :data-row-index="row.index">
        <div class="repeatable-row-header">
          <span :id="row.labelId" class="repeatable-row-title">{{ row.label }}</span>
          <div v-if="!readOnly" class="repeatable-row-actions">
            <template v-if="allowReorder">
              <button type="button" class="repeatable-row-btn" data-repeatable-action="up" :data-row-index="row.index" :aria-label="row.moveUpLabel" :disabled="!row.canMoveUp">↑</button>
              <button type="button" class="repeatable-row-btn" data-repeatable-action="down" :data-row-index="row.index" :aria-label="row.moveDownLabel" :disabled="!row.canMoveDown">↓</button>
            </template>
            <button v-if="allowDuplicate" type="button" class="repeatable-row-btn" data-repeatable-action="duplicate" :data-row-index="row.index" :aria-label="row.duplicateLabel" :disabled="!row.canDuplicate">{{ row.duplicateText }}</button>
            <button type="button" class="repeatable-row-btn" data-repeatable-action="remove" :data-row-index="row.index" :aria-label="row.removeLabel" :disabled="!row.canRemove">{{ row.removeText }}</button>
          </div>
        </div>
        <div class="repeatable-row-fields">
          <slot name="row" :row="row">
            <div v-for="item in row.fields" :key="item.fieldName" class="repeatable-field">
              <label :for="item.id" class="repeatable-field-label">{{ item.label }}</label>
              <select
                v-if="item.type === 'select'"
                :id="item.id"
                :name="item.name"
                class="repeatable-field-control"
                :data-row-index="row.index"
                :data-field-name="item.fieldName"
                :value="item.value"
                :disabled="disabled || readOnly"
                :required="item.required"
                :aria-required="item.ariaRequired ? 'true' : undefined"
                :aria-invalid="item.error ? 'true' : undefined"
                :aria-describedby="item.describedBy"
              >
                <option v-for="opt in item.options" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
              </select>
              <input
                v-else
                :id="item.id"
                :type="item.type"
                :name="item.name"
                class="repeatable-field-control"
                :data-row-index="row.index"
                :data-field-name="item.fieldName"
                :value="item.value"
                :placeholder="item.placeholder"
                :autocomplete="item.autocomplete"
                :min="item.min"
                :max="item.max"
                :step="item.step"
                :disabled="disabled"
                :readonly="readOnly"
                :required="item.required"
                :aria-required="item.ariaRequired ? 'true' : undefined"
                :aria-invalid="item.error ? 'true' : undefined"
                :aria-describedby="item.describedBy"
              />
              <input v-if="item.type === 'select' && readOnly && !disabled" type="hidden" :name="item.name" :value="item.value" />
              <span v-if="item.error" :id="`${item.id}-error`" class="repeatable-field-error">{{ item.error }}</span>
            </div>
          </slot>
        </div>
      </div>
    </div>
    <p v-if="view.limitText" class="repeatable-rows-limit">{{ view.limitText }}</p>
    <button v-if="!readOnly" type="button" class="repeatable-rows-add" data-repeatable-action="add" :disabled="!view.canAdd">
      {{ view.addLabel }}
    </button>
    <p :id="`${id}-error`" class="repeatable-rows-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
    <p class="repeatable-rows-status" role="status">{{ view.status }}</p>
    <input type="text" class="repeatable-rows-sentinel" tabindex="-1" aria-hidden="true" :disabled="disabled" />
  </fieldset>
</template>
