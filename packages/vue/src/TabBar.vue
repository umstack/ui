<script setup lang="ts">
import '@umstack/core/css/tab-bar'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import {
  buildTabBarView,
  computeTabBarOverflow,
  nextTabAfterClose,
  resolveTabBarValue,
  TabBarController,
  type TabBarItem,
  type TabBarLabels,
  type TabBarOverflowMode,
  type TabBarOverflowSplit,
  type TabBarReorderEvent,
} from '@umstack/core'

export interface TabBarProps {
  items: readonly TabBarItem[]
  label?: string
  value?: string
  defaultValue?: string
  overflow?: TabBarOverflowMode
  maxVisible?: number
  closable?: boolean
  addable?: boolean
  reorderable?: boolean
  labels?: Partial<TabBarLabels>
}

const props = withDefaults(defineProps<TabBarProps>(), {
  label: 'Tabs',
  overflow: 'more',
  closable: false,
  addable: false,
  reorderable: false,
})

const emit = defineEmits<{
  'update:value': [value: string]
  select: [value: string, item: TabBarItem, event?: Event]
  close: [value: string, item: TabBarItem]
  add: []
  reorder: [event: TabBarReorderEvent]
}>()

const internalValue = ref<string | undefined>(props.defaultValue)
const menuOpen = ref(false)
const measuredSplit = ref<TabBarOverflowSplit | undefined>(undefined)
const rootRef = ref<HTMLElement | null>(null)
let controller: TabBarController | undefined

const activeValue = computed(() => resolveTabBarValue(props.items, props.value, internalValue.value))
const view = computed(() => {
  const fallback = computeTabBarOverflow(props.items.length, { overflow: props.overflow, maxVisible: props.maxVisible })
  const split = measuredSplit.value
    && measuredSplit.value.visibleIndices.length + measuredSplit.value.overflowIndices.length === props.items.length
    ? measuredSplit.value
    : fallback
  return buildTabBarView(props, activeValue.value, split)
})

function handleSelect(item: TabBarItem, event?: Event) {
  if (item.disabled) {
    event?.preventDefault()
    return
  }
  if (props.value === undefined) internalValue.value = item.value
  controller?.setMenuOpen(false, false)
  menuOpen.value = false
  emit('update:value', item.value)
  emit('select', item.value, item, event)
}

function handleClose(item: TabBarItem) {
  if (props.value === undefined) {
    internalValue.value = nextTabAfterClose(props.items, item.value, activeValue.value)
  }
  emit('close', item.value, item)
}

function handleReorder(fromIndex: number, toIndex: number) {
  const item = props.items[fromIndex]
  if (!item) return
  emit('reorder', { value: item.value, fromIndex, toIndex })
}

function toggleMore() {
  const next = !menuOpen.value
  controller?.setMenuOpen(next, false)
  menuOpen.value = next
  if (next) queueMicrotask(() => controller?.focusMenuItem(0))
}

function bindController() {
  controller?.disconnect()
  controller = undefined
  if (!rootRef.value) return
  controller = new TabBarController({
    root: rootRef.value,
    getOptions: () => props,
    onOverflowChange: split => { measuredSplit.value = split },
    onMenuOpenChange: open => { menuOpen.value = open },
    requestSelect: handleSelect,
    requestClose: handleClose,
    requestReorder: handleReorder,
  })
  controller.connect()
}

onMounted(bindController)
watch(() => view.value.isLinkNav, () => queueMicrotask(bindController))
watch(() => [props.items, props.overflow, props.maxVisible], () => {
  measuredSplit.value = undefined
  controller?.measure()
})
onUnmounted(() => {
  controller?.disconnect()
  controller = undefined
})
</script>

<template>
  <component
    :is="view.isLinkNav ? 'nav' : 'div'"
    ref="rootRef"
    class="tab-bar"
    :aria-label="view.isLinkNav ? label : undefined"
    :data-overflow="overflow"
  >
    <div
      class="tab-bar-list"
      :role="view.isLinkNav ? undefined : 'tablist'"
      :aria-label="view.isLinkNav ? undefined : label"
    >
      <div
        v-for="entry in view.visible"
        :key="entry.item.value"
        class="tab-bar-entry"
        :data-value="entry.item.value"
        :data-index="entry.index"
        :data-active="entry.active ? 'true' : undefined"
        :draggable="reorderable && !entry.disabled ? true : undefined"
      >
        <a
          v-if="entry.item.href !== undefined"
          class="tab-bar-tab"
          :href="entry.href"
          :data-value="entry.item.value"
          :data-active="entry.active ? 'true' : undefined"
          :data-disabled="entry.disabled ? 'true' : undefined"
          :aria-current="entry.active ? 'page' : undefined"
          :aria-disabled="entry.disabled ? 'true' : undefined"
          :tabindex="entry.disabled ? -1 : undefined"
          @click="handleSelect(entry.item, $event)"
        >
          {{ entry.item.label }}
          <span v-if="entry.item.badge !== undefined && entry.item.badge !== ''" class="tab-bar-badge">{{ entry.item.badge }}</span>
        </a>
        <button
          v-else
          type="button"
          role="tab"
          class="tab-bar-tab"
          :data-value="entry.item.value"
          :data-active="entry.active ? 'true' : undefined"
          :data-disabled="entry.disabled ? 'true' : undefined"
          :aria-selected="entry.active"
          :aria-disabled="entry.disabled ? 'true' : undefined"
          :disabled="entry.disabled"
          :tabindex="entry.active ? 0 : -1"
          @click="handleSelect(entry.item, $event)"
        >
          {{ entry.item.label }}
          <span v-if="entry.item.badge !== undefined && entry.item.badge !== ''" class="tab-bar-badge">{{ entry.item.badge }}</span>
        </button>
        <button
          v-if="entry.closable"
          type="button"
          class="tab-bar-close"
          :aria-label="view.labels.close(entry.item.label)"
          @click.stop="handleClose(entry.item); controller?.announceClose(entry.item)"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>

    <div v-if="view.overflow.length > 0" class="tab-bar-more">
      <button
        type="button"
        class="tab-bar-more-trigger"
        aria-haspopup="menu"
        :aria-expanded="menuOpen"
        :data-has-active="view.overflowHasActive ? 'true' : undefined"
        @click="toggleMore"
      >
        {{ view.labels.moreCount(view.overflow.length) }}
      </button>
      <div class="tab-bar-more-menu" role="menu" :aria-label="view.labels.moreMenu" :hidden="!menuOpen">
        <div v-for="entry in view.overflow" :key="entry.item.value" class="tab-bar-more-row">
          <a
            v-if="entry.item.href !== undefined"
            role="menuitem"
            class="tab-bar-more-item"
            :href="entry.href"
            :data-value="entry.item.value"
            :data-active="entry.active ? 'true' : undefined"
            :data-disabled="entry.disabled ? 'true' : undefined"
            :aria-current="entry.active ? 'page' : undefined"
            :aria-disabled="entry.disabled ? 'true' : undefined"
            tabindex="-1"
            @click="handleSelect(entry.item, $event)"
          >{{ entry.item.label }}</a>
          <button
            v-else
            type="button"
            role="menuitem"
            class="tab-bar-more-item"
            :data-value="entry.item.value"
            :data-active="entry.active ? 'true' : undefined"
            :data-disabled="entry.disabled ? 'true' : undefined"
            :aria-disabled="entry.disabled ? 'true' : undefined"
            :disabled="entry.disabled"
            tabindex="-1"
            @click="handleSelect(entry.item, $event)"
          >{{ entry.item.label }}</button>
          <button
            v-if="entry.closable"
            type="button"
            class="tab-bar-close"
            :aria-label="view.labels.close(entry.item.label)"
            @click.stop="handleClose(entry.item); controller?.announceClose(entry.item)"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
    </div>

    <button v-if="addable" type="button" class="tab-bar-add" :aria-label="view.labels.add" @click="emit('add')">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
        <path d="M12 5v14M5 12h14" />
      </svg>
    </button>
  </component>
</template>
