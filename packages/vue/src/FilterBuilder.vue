<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, onUpdated, ref, useId } from 'vue'
import { FilterBuilderController, FilterBuilderState } from '@umstack/core'
import type { FilterGroup } from '@umstack/core'
import type { FilterBuilderProps } from './pickers-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/filter-builder'

const props = withDefaults(defineProps<FilterBuilderProps>(), {
  allowGroups: true,
})
const emit = defineEmits<{ 'update:value': [value: FilterGroup]; valueChange: [value: FilterGroup] }>()

const id = `${useId()}-filter-builder`
const rootRef = ref<HTMLDivElement | null>(null)
const version = ref(0)
const i18n = useI18n()
const state = new FilterBuilderState(id, { ...props, i18n: props.i18n ?? i18n.value })
let controller: FilterBuilderController | undefined

const view = computed(() => {
  version.value
  state.sync({ ...props, i18n: props.i18n ?? i18n.value })
  return state.view
})

onMounted(() => {
  controller = new FilterBuilderController(rootRef.value!, state, {
    onValueChange: group => {
      emit('update:value', group)
      emit('valueChange', group)
    },
    render: () => { version.value++ },
  })
  controller.connect()
})
onUpdated(() => controller?.sync())
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <div
    ref="rootRef"
    class="filter-builder"
    role="group"
    :aria-label="view.groupLabel"
    :aria-labelledby="view.groupLabelledby"
    :aria-describedby="view.describedBy"
    :data-disabled="disabled ? 'true' : undefined"
    :data-required="required ? 'true' : undefined"
    :data-invalid="view.error ? 'true' : undefined"
  >
    <span v-if="label" :id="`${id}-label`" class="filter-builder-label">{{ label }}</span>
    <div class="filter-builder-body" />
    <input
      type="text"
      class="filter-builder-value"
      :name="name"
      :value="view.serialized"
      :disabled="disabled"
      :required="view.behavior === 'native' && required"
      tabindex="-1"
      aria-hidden="true"
      autocomplete="off"
    />
    <p v-if="description" :id="`${id}-description`" class="filter-builder-description">{{ description }}</p>
    <p :id="`${id}-error`" class="filter-builder-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
    <p class="filter-builder-status" role="status">{{ view.status }}</p>
  </div>
</template>
