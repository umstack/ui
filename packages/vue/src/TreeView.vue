<script setup lang="ts">
import '@umstack/core/css/tree-view'
import { TreeController, TreeState } from '@umstack/core'
import type { TreeItem, TreeOptions, TreeRow } from '@umstack/core'
import { computed, onMounted, onUnmounted, onUpdated, ref, useAttrs } from 'vue'
import { rowValues } from './tree-row.js'
import type { TreeViewProps } from './tree-view-types.js'
import { useI18n } from './i18n.js'

defineOptions({ inheritAttrs: false })
const props = defineProps<TreeViewProps>()
const emit = defineEmits<{
  'update:expandedKeys': [keys: string[]]
  expandedChange: [keys: string[]]
  'update:selectedKeys': [keys: string[]]
  selectionChange: [keys: string[]]
  action: [key: string]
}>()
defineSlots<{
  /** Replaces the label and description. Keep it free of controls: a tree item has no inner tab stops. */
  item?: (props: { item: TreeItem; row: TreeRow }) => unknown
}>()

const attrs = useAttrs()
const i18n = useI18n()
const attributes = computed(() => {
  const { 'aria-label': label, 'aria-labelledby': labelledby, 'aria-describedby': describedby, ...root } = attrs
  return { root, tree: { 'aria-label': label as string | undefined ?? props.label, 'aria-labelledby': labelledby as string | undefined, 'aria-describedby': describedby as string | undefined } }
})

const readOptions = (): TreeOptions => ({
  ...props,
  i18n: props.i18n ?? i18n.value,
  onExpandedChange: (keys) => { emit('update:expandedKeys', keys); emit('expandedChange', keys) },
  onSelectionChange: (keys) => { emit('update:selectedKeys', keys); emit('selectionChange', keys) },
  onAction: key => emit('action', key),
})
const state = new TreeState(readOptions())
const version = ref(0)
// Indexing reads every item, so in-place edits of a reactive list are tracked here, not on each key press.
const synced = computed(() => { state.sync(readOptions()); return {} })
const view = computed(() => {
  synced.value
  version.value
  return { rows: state.rows, announcement: state.announcement, emptyText: state.emptyText }
})

const treeRef = ref<HTMLDivElement | null>(null)
const abort = new AbortController()
let controller: TreeController | undefined
onMounted(() => {
  controller = new TreeController(state, treeRef.value!, () => { version.value++ })
  controller.connect(abort.signal)
  controller.paint()
})
onUpdated(() => controller?.paint())
onUnmounted(() => abort.abort())

defineExpose({ focus: (options?: FocusOptions) => controller?.focus(undefined, options) })
</script>

<template>
  <div v-bind="attributes.root" class="tree-view" :data-disabled="disabled ? 'true' : undefined">
    <div
      v-bind="attributes.tree"
      ref="treeRef"
      class="tree-view-items"
      role="tree"
      :aria-multiselectable="selectionMode === 'multiple' || undefined"
      :aria-disabled="disabled || undefined"
      :hidden="!view.rows.length"
    >
      <div
        v-for="row in view.rows"
        :key="row.key"
        v-memo="$slots.item ? [{}] : rowValues(row)"
        v-bind="row.attributes"
        class="tree-view-item"
        :tabindex="row.kind === 'loading' ? undefined : row.tabIndex"
        :style="{ '--tree-view-level': row.level }"
      >
        <span v-bind="row.toggleAttributes" class="tree-view-toggle" />
        <span class="tree-view-content">
          <slot v-if="row.kind === 'item'" name="item" :item="row.item" :row="row">{{ row.text }}<span v-if="row.item.description" class="tree-view-description">{{ row.item.description }}</span></slot>
          <template v-else>{{ row.text }}</template>
        </span>
      </div>
    </div>
    <div class="tree-view-empty" :hidden="view.rows.length > 0">{{ view.emptyText }}</div>
    <span class="tree-view-announcement" role="status">{{ view.announcement }}</span>
  </div>
</template>
