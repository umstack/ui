<script setup lang="ts">
import '@umstack/core/css/dropdown'
import '@umstack/core/css/kanban'
import { KanbanController, KanbanState } from '@umstack/core'
import type { KanbanCard, KanbanCardView, KanbanMoveEvent, KanbanOptions } from '@umstack/core'
import { computed, onMounted, onUnmounted, onUpdated, ref } from 'vue'
import type { KanbanProps } from './kanban-types.js'
import { useI18n } from './i18n.js'

const props = defineProps<KanbanProps>()
const emit = defineEmits<{
  /** An event cannot return a promise, so pass it to `move.waitUntil`. */
  move: [move: KanbanMoveEvent]
}>()
defineSlots<{
  /** Replaces the label and description of a card. Links, buttons and fields inside keep their own clicks and keys. */
  card?: (props: { card: KanbanCard; view: KanbanCardView }) => unknown
}>()

const i18n = useI18n()
const readOptions = (): KanbanOptions => ({ ...props, i18n: props.i18n ?? i18n.value, onMove: move => emit('move', move) })
const state = new KanbanState(readOptions())
const version = ref(0)
// Reads every card, so in-place edits of a reactive list are tracked here, not on each key press.
const synced = computed(() => { state.sync(readOptions()); return {} })
const view = computed(() => {
  synced.value
  version.value
  return { columns: state.columns, menu: state.menu, empty: state.labels.empty }
})

const rootRef = ref<HTMLDivElement | null>(null)
const abort = new AbortController()
let controller: KanbanController | undefined
onMounted(() => {
  controller = new KanbanController(state, rootRef.value!, () => { version.value++ })
  controller.connect(abort.signal)
  controller.paint()
})
onUpdated(() => controller?.paint())
onUnmounted(() => abort.abort())

defineExpose({ focus: (options?: FocusOptions) => controller?.focus(options) })
</script>

<template>
  <div ref="rootRef" class="kanban" role="group" :aria-label="label" :data-read-only="readOnly ? 'true' : undefined">
    <div class="kanban-columns" :tabindex="readOnly ? 0 : undefined">
      <div v-for="column in view.columns" :key="column.key" v-bind="column.attributes" class="kanban-column">
        <div class="kanban-header">
          <div v-bind="column.titleAttributes" class="kanban-title">{{ column.column.label }}</div>
          <span class="kanban-count" aria-hidden="true">{{ column.countText }}</span>
          <span class="kanban-hidden">{{ column.countLabel }}</span>
        </div>
        <ul v-bind="column.listAttributes" class="kanban-list">
          <li v-for="item in column.cards" :key="item.key" v-bind="item.attributes" class="kanban-card">
            <button v-if="!readOnly" type="button" v-bind="item.handleAttributes" class="kanban-control kanban-handle" :tabindex="item.tabIndex" />
            <div class="kanban-content">
              <slot name="card" :card="item.card" :view="item">{{ item.card.label }}<span v-if="item.card.description" class="kanban-description">{{ item.card.description }}</span></slot>
            </div>
            <button v-if="!readOnly" type="button" v-bind="item.menuButtonAttributes" class="kanban-control" :tabindex="item.tabIndex" />
          </li>
        </ul>
        <p class="kanban-empty" :hidden="column.cards.length > 0">{{ view.empty }}</p>
      </div>
    </div>
    <div v-if="!readOnly" class="kanban-menu dropdown" :dir="i18n.hasProvider ? i18n.direction : undefined" popover="auto" role="menu" :aria-label="view.menu.label">
      <button v-for="item in view.menu.items" :key="item.key" type="button" v-bind="item.attributes" class="dropdown-item" tabindex="-1">
        {{ item.label }}<span v-if="item.hint" class="kanban-menu-hint">{{ item.hint }}</span>
      </button>
    </div>
  </div>
</template>
