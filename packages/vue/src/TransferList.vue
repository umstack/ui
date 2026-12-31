<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId, watch } from 'vue'
import { TransferListController, TransferListState } from '@umstack/core'
import type { TransferListProps } from './transfer-list-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/transfer-list'

const props = withDefaults(defineProps<TransferListProps>(), { searchable: true })
const emit = defineEmits<{
  'update:value': [value: string[]]
  valueChange: [value: string[]]
}>()

const id = `${useId()}-transfer-list`
const i18n = useI18n()
const rootRef = ref<HTMLDivElement | null>(null)
const version = ref(0)
const state = new TransferListState(id, { ...props, locale: props.locale ?? i18n.value.locale, i18n: props.i18n ?? i18n.value })
let controller: TransferListController | undefined

const view = computed(() => {
  version.value
  state.sync({ ...props, locale: props.locale ?? i18n.value.locale, i18n: props.i18n ?? i18n.value })
  return state.view
})
const panels = computed(() => [view.value.available, view.value.chosen])

onMounted(() => {
  controller = new TransferListController(rootRef.value!, state, {
    name: () => props.name,
    onValueChange: value => {
      emit('update:value', value)
      emit('valueChange', value)
    },
    render: () => { version.value++ },
  })
})
onUpdated(() => controller?.update())
// The template does not read the name, so changing it alone does not render.
watch(() => props.name, () => controller?.update())
onUnmounted(() => controller?.dispose())
</script>

<template>
  <div
    ref="rootRef"
    class="transfer-list"
    role="group"
    :aria-label="view.groupLabel"
    :aria-labelledby="view.groupLabelledby"
    :aria-describedby="view.describedBy"
    :data-disabled="disabled ? 'true' : undefined"
    :data-readonly="readOnly ? 'true' : undefined"
    :data-required="required ? 'true' : undefined"
    :data-invalid="view.error ? 'true' : undefined"
  >
    <span v-if="label" :id="`${id}-label`" class="transfer-list-label">{{ label }}</span>
    <p v-if="description" :id="`${id}-description`" class="transfer-list-description">{{ description }}</p>
    <div class="transfer-list-layout">
      <template v-for="panel in panels" :key="panel.side">
        <div v-if="panel.side === 'chosen'" class="transfer-list-moves">
          <button
            v-for="item in view.moves"
            :key="item.action"
            type="button"
            class="transfer-list-button"
            :data-transfer-action="item.action"
            :aria-label="item.label"
            :title="item.label"
            :aria-disabled="item.inactive ? 'true' : undefined"
            :disabled="view.locked"
          />
        </div>
        <!-- Inputs have no bound value: the controller owns their live state. -->
        <div class="transfer-list-panel" :data-side="panel.side">
          <div class="transfer-list-header">
            <span :id="panel.titleId" class="transfer-list-title">{{ panel.title }}</span>
            <span :id="panel.countId" class="transfer-list-count">{{ panel.count }}</span>
          </div>
          <input
            v-if="view.searchable"
            type="search"
            class="transfer-list-search"
            :aria-label="panel.searchLabel"
            :placeholder="panel.searchText"
            autocomplete="off"
            :disabled="disabled"
          />
          <label class="transfer-list-select-all">
            <input
              type="checkbox"
              class="transfer-list-select-all-input"
              :aria-label="panel.selectAllLabel"
              :disabled="view.locked"
            />
            <span>{{ panel.selectAllText }}</span>
          </label>
          <ul
            :id="panel.listId"
            class="transfer-list-items"
            role="listbox"
            aria-multiselectable="true"
            :aria-labelledby="panel.titleId"
            :aria-describedby="panel.describedBy"
            :aria-activedescendant="panel.activeId"
            :aria-keyshortcuts="panel.keyShortcuts"
            :aria-disabled="disabled ? 'true' : undefined"
            :aria-readonly="readOnly ? 'true' : undefined"
            :aria-required="panel.side === 'chosen' && required ? 'true' : undefined"
            :aria-invalid="panel.side === 'chosen' && view.error ? 'true' : undefined"
            :tabindex="panel.tabIndex"
            :hidden="!panel.rows.length"
          >
            <li
              v-for="row in panel.rows"
              :id="row.id"
              :key="row.value"
              class="transfer-list-item"
              role="option"
              :aria-selected="row.selected"
              :aria-disabled="row.disabled ? 'true' : undefined"
              :data-value="row.value"
              :data-selected="row.selected ? 'true' : undefined"
              :data-disabled="row.disabled ? 'true' : undefined"
              :data-active="row.active ? 'true' : undefined"
            >
              <span class="transfer-list-mark" aria-hidden="true" />
              <span class="transfer-list-content">
                {{ row.label }}
                <span v-if="row.description" class="transfer-list-item-description">{{ row.description }}</span>
              </span>
            </li>
          </ul>
          <p v-if="panel.message" class="transfer-list-empty">{{ panel.message }}</p>
          <div v-if="panel.side === 'chosen' && view.orders.length" class="transfer-list-orders">
            <button
              v-for="item in view.orders"
              :key="item.action"
              type="button"
              class="transfer-list-button"
              :data-transfer-action="item.action"
              :aria-label="item.label"
              :title="item.label"
              :aria-disabled="item.inactive ? 'true' : undefined"
              :disabled="view.locked"
            />
          </div>
        </div>
      </template>
    </div>
    <span class="transfer-list-values" hidden />
    <p :id="`${id}-error`" class="transfer-list-error" aria-live="polite">{{ view.error }}</p>
  </div>
</template>
