<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { SettingsListController, SettingsListState } from '@umstack/core'
import type { SettingsListProps } from './small-display-types.js'
import '@umstack/core/css/settings-list'

const props = withDefaults(defineProps<SettingsListProps>(), {
  divided: true,
})
const emit = defineEmits<{
  itemChange: [id: string, checked: boolean, values: Record<string, boolean>]
  'update:values': [values: Record<string, boolean>]
  valuesChange: [values: Record<string, boolean>]
}>()

const root = ref<HTMLElement | null>(null)
const version = ref(0)
const state = new SettingsListState(`${useId()}-settings`, { ...props })
let controller: SettingsListController | undefined

const view = computed(() => {
  version.value
  state.sync({ ...props })
  return state.view
})

onMounted(() => {
  controller = new SettingsListController(root.value!, state, {
    handlers: () => ({
      onItemChange: (id, checked, values) => emit('itemChange', id, checked, values),
      onValuesChange: values => {
        emit('update:values', values)
        emit('valuesChange', values)
      },
    }),
    render: () => { version.value++ },
  })
})
onUpdated(() => controller?.update())
onUnmounted(() => controller?.dispose())
</script>

<template>
  <section
    ref="root"
    class="settings-list"
    :aria-label="view.ariaLabel"
    :aria-labelledby="view.labelledBy"
    :aria-describedby="view.describedBy"
    :data-variant="view.variant"
    :data-size="view.size"
    :data-divided="view.divided ? '' : undefined"
    :data-disabled="disabled ? '' : undefined"
    :data-disable-animation="disableAnimation ? '' : undefined"
  >
    <div v-if="view.title || view.description" class="settings-list-header">
      <component :is="`h${view.headingLevel}`" v-if="view.title" :id="view.titleId" class="settings-list-title">{{ view.title }}</component>
      <p v-if="view.description" :id="view.descriptionId" class="settings-list-description">{{ view.description }}</p>
    </div>
    <ul class="settings-list-items" role="list">
      <li
        v-for="row in view.rows"
        :key="row.id"
        class="settings-list-row"
        :data-item-id="row.id"
        :data-disabled="row.disabled ? '' : undefined"
        :data-readonly="row.readOnly ? '' : undefined"
      >
        <div class="settings-list-info">
          <label v-if="row.isSwitch" :for="row.inputId" class="settings-list-label">{{ row.label }}</label>
          <span v-else class="settings-list-label">{{ row.label }}</span>
          <span v-if="row.description" :id="row.descriptionId" class="settings-list-item-description">{{ row.description }}</span>
        </div>
        <div class="settings-list-trailing">
          <span v-if="row.value" :id="row.valueId" class="settings-list-value">{{ row.value }}</span>
          <span v-if="row.isSwitch" class="settings-list-switch">
            <!-- The controller owns the live value. -->
            <input
              :id="row.inputId"
              type="checkbox"
              role="switch"
              class="settings-list-switch-input"
              :name="row.name"
              :value="row.formValue"
              :checked="row.checked"
              :disabled="row.disabled"
              :aria-readonly="row.readOnly ? 'true' : undefined"
              :aria-describedby="row.describedBy"
            />
            <span class="settings-list-switch-track" aria-hidden="true"><span class="settings-list-switch-thumb" /></span>
          </span>
        </div>
      </li>
    </ul>
  </section>
</template>
