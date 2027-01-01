<script setup lang="ts">
import '@umstack/core/css/tree-view'
import '@umstack/core/css/tree-select'
import { TreeSelectController, TreeSelectState } from '@umstack/core'
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { rowValues } from './tree-row.js'
import type { TreeSelectProps } from './tree-select-types.js'
import { useI18n } from './i18n.js'

const props = withDefaults(defineProps<TreeSelectProps>(), { variant: 'flat', size: 'md', fullWidth: true })
const emit = defineEmits<{
  'update:selectedKeys': [keys: string[]]
  /** With several choices, a fully ticked parent is reported instead of its children. */
  selectionChange: [keys: string[]]
}>()

const id = `${useId()}-tree-select`
const i18n = useI18n()
const rootRef = ref<HTMLDivElement | null>(null)
const version = ref(0)
const state = new TreeSelectState(id, { ...props, locale: props.locale ?? i18n.value.locale, i18n: props.i18n ?? i18n.value })
// Indexing reads every item, so in-place edits of a reactive list are tracked here, not on each key press.
const synced = computed(() => { state.sync({ ...props, locale: props.locale ?? i18n.value.locale, i18n: props.i18n ?? i18n.value }); return {} })
const view = computed(() => {
  synced.value
  version.value
  return state.view
})

const abort = new AbortController()
let controller: TreeSelectController | undefined
onMounted(() => {
  controller = new TreeSelectController(rootRef.value!, state, {
    onSelectionChange: keys => {
      emit('update:selectedKeys', keys)
      emit('selectionChange', keys)
    },
    render: () => { version.value++ },
  })
  controller.connect(abort.signal)
  controller.paint()
})
onUpdated(() => controller?.paint())
onUnmounted(() => abort.abort())
</script>

<template>
  <div
    ref="rootRef"
    class="tree-select"
    :data-variant="variant"
    :data-size="size"
    :data-radius="radius"
    :data-full-width="fullWidth ? 'true' : undefined"
    :data-disabled="disabled ? 'true' : undefined"
    :data-required="required ? 'true' : undefined"
    :data-invalid="view.error ? 'true' : undefined"
  >
    <label v-if="label" :id="`${id}-label`" :for="`${id}-trigger`" class="tree-select-label">{{ label }}</label>
    <div class="tree-select-field">
      <button
        :id="`${id}-trigger`"
        type="button"
        class="tree-select-trigger"
        role="combobox"
        aria-haspopup="dialog"
        :aria-expanded="view.open"
        :aria-controls="`${id}-popover`"
        :aria-label="view.ariaLabel"
        :aria-labelledby="view.ariaLabelledby"
        :aria-describedby="view.describedBy"
        :aria-required="required ? 'true' : undefined"
        :aria-readonly="readOnly ? 'true' : undefined"
        :aria-invalid="view.error ? 'true' : undefined"
        :disabled="disabled"
        :popovertarget="view.locked ? undefined : `${id}-popover`"
      >
        <span class="tree-select-value" :data-empty="view.empty ? 'true' : undefined">{{ view.text }}</span>
      </button>
      <button v-if="view.showClear" type="button" class="tree-select-clear" :aria-label="view.labels.clear">×</button>
      <select class="tree-select-native" :name="name" :disabled="disabled" :required="view.required" tabindex="-1" aria-hidden="true" />
    </div>
    <div
      :id="`${id}-popover`"
      class="tree-select-popover"
      :dir="i18n.hasProvider ? i18n.direction : undefined"
      popover="auto"
      role="dialog"
      tabindex="-1"
      :aria-label="view.ariaLabel"
      :aria-labelledby="view.ariaLabelledby"
    >
      <input
        v-if="searchable"
        type="search"
        class="tree-select-search"
        autocomplete="off"
        enterkeyhint="search"
        :aria-label="view.labels.search"
        :placeholder="view.labels.search"
      />
      <div class="tree-view">
        <div
          class="tree-view-items"
          role="tree"
          :aria-label="view.ariaLabel"
          :aria-labelledby="view.ariaLabelledby"
          :aria-multiselectable="view.multiple || undefined"
          :hidden="!view.rows.length"
        >
          <div
            v-for="row in view.rows"
            :key="row.key"
            v-memo="rowValues(row)"
            v-bind="row.attributes"
            class="tree-view-item"
            :tabindex="row.kind === 'loading' ? undefined : row.tabIndex"
            :style="{ '--tree-view-level': row.level }"
          >
            <span v-bind="row.toggleAttributes" class="tree-view-toggle" />
            <span class="tree-view-content">{{ row.text }}<span v-if="row.kind === 'item' && row.item.description" class="tree-view-description">{{ row.item.description }}</span></span>
          </div>
        </div>
        <div class="tree-view-empty" :hidden="!view.open || view.rows.length > 0">{{ view.emptyText }}</div>
        <span class="tree-view-announcement" role="status">{{ view.announcement }}</span>
        <span class="tree-view-announcement" role="status">{{ view.searchStatus }}</span>
      </div>
    </div>
    <p v-if="description" :id="`${id}-description`" class="tree-select-description">{{ description }}</p>
    <p :id="`${id}-error`" class="tree-select-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
  </div>
</template>
