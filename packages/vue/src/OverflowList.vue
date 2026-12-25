<script setup lang="ts">
import '@umstack/core/css/overflow-list'
import { useI18n } from './i18n.js'
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import {
  OverflowListController,
  formatOverflowCount,
  overflowListLabels,
  overflowListStyle,
  partitionOverflowItems,
  type OverflowCollapseFrom,
  type OverflowCountResult,
  type OverflowListItem,
  type OverflowListLabels,
} from '@umstack/core'

export interface OverflowListProps {
  items: readonly OverflowListItem[]
  label?: string
  gap?: number | string
  minVisible?: number
  maxVisible?: number
  collapseFrom?: OverflowCollapseFrom
  labels?: Partial<OverflowListLabels>
}

const props = withDefaults(defineProps<OverflowListProps>(), {
  collapseFrom: 'end',
})

const emit = defineEmits<{
  select: [key: string, item: OverflowListItem]
  overflowChange: [result: OverflowCountResult]
}>()

const menuId = useId()
const rootRef = ref<HTMLDivElement | null>(null)
const initialVisible = props.maxVisible !== undefined && Number.isFinite(props.maxVisible)
  ? Math.min(Math.max(0, Math.floor(props.maxVisible)), props.items.length)
  : props.items.length

const visibleCount = ref(initialVisible)
const menuOpen = ref(false)
const activeMenuIndex = ref(-1)
let controller: OverflowListController | undefined

const i18n = useI18n()
const copy = computed(() => overflowListLabels(props.labels, props.label, i18n.value))
const partitioned = computed(() => partitionOverflowItems(props.items, visibleCount.value, props.collapseFrom))
const visibleKeys = computed(() => new Set(partitioned.value.visible.map(item => item.key)))
const hiddenItems = computed(() => partitioned.value.hidden)
const trackStyle = computed(() => overflowListStyle({ gap: props.gap }))

onMounted(() => {
  if (!rootRef.value) return
  controller = new OverflowListController({
    getOptions: () => ({
      items: props.items,
      label: props.label,
      gap: props.gap,
      minVisible: props.minVisible,
      maxVisible: props.maxVisible,
      collapseFrom: props.collapseFrom,
      labels: props.labels,
      onSelect: (key, item) => emit('select', key, item),
      onOverflowChange: result => emit('overflowChange', result),
    }),
    onUpdate: state => {
      visibleCount.value = state.visibleCount
      menuOpen.value = state.menuOpen
      activeMenuIndex.value = state.activeMenuIndex
    },
  })
  controller.connect(rootRef.value)
})

onBeforeUnmount(() => {
  controller?.disconnect()
  controller = undefined
})

// The items must be rendered before they are measured.
watch(() => [...props.items, props.maxVisible, props.minVisible, props.gap, props.collapseFrom], () => {
  controller?.sync()
}, { flush: 'post' })
</script>

<template>
  <div ref="rootRef" class="overflow-list">
    <ul class="overflow-list-track" role="list" :aria-label="copy.listLabel" :style="trackStyle">
      <li v-if="collapseFrom === 'start'" class="overflow-list-entry" :hidden="hiddenItems.length === 0">
        <button
          type="button"
          class="overflow-list-trigger"
          :hidden="hiddenItems.length === 0"
          aria-haspopup="menu"
          :aria-expanded="menuOpen"
          :aria-controls="menuId"
          :aria-label="formatOverflowCount(hiddenItems.length, copy.overflowTriggerLabel)"
          @click="controller?.toggleMenu()"
          @keydown="controller?.handleTriggerKeyDown($event)"
        >
          {{ formatOverflowCount(hiddenItems.length, copy.moreText) }}
        </button>
      </li>

      <li
        v-for="item in items"
        :key="item.key"
        class="overflow-list-entry"
        :data-overflow-item="item.key"
        :hidden="!visibleKeys.has(item.key)"
      >
        <a
          v-if="item.href && !item.disabled"
          class="overflow-list-item"
          :href="item.href"
          @click="controller?.selectItem(item, false)"
        >
          <span>{{ item.label }}</span>
          <span v-if="item.badge" class="overflow-list-badge">{{ item.badge }}</span>
        </a>
        <button
          v-else
          type="button"
          class="overflow-list-item"
          :disabled="item.disabled"
          :aria-disabled="item.disabled ? 'true' : undefined"
          @click="controller?.selectItem(item, false)"
        >
          <span>{{ item.label }}</span>
          <span v-if="item.badge" class="overflow-list-badge">{{ item.badge }}</span>
        </button>
      </li>

      <li v-if="collapseFrom !== 'start'" class="overflow-list-entry" :hidden="hiddenItems.length === 0">
        <button
          type="button"
          class="overflow-list-trigger"
          :hidden="hiddenItems.length === 0"
          aria-haspopup="menu"
          :aria-expanded="menuOpen"
          :aria-controls="menuId"
          :aria-label="formatOverflowCount(hiddenItems.length, copy.overflowTriggerLabel)"
          @click="controller?.toggleMenu()"
          @keydown="controller?.handleTriggerKeyDown($event)"
        >
          {{ formatOverflowCount(hiddenItems.length, copy.moreText) }}
        </button>
      </li>
    </ul>

    <div
      :id="menuId"
      class="overflow-list-menu"
      role="menu"
      :aria-label="copy.overflowMenuLabel"
      :hidden="!menuOpen || hiddenItems.length === 0"
      @keydown="controller?.handleMenuKeyDown($event)"
    >
      <template v-for="(item, idx) in hiddenItems" :key="item.key">
        <a
          v-if="item.href && !item.disabled"
          class="overflow-list-menu-item"
          role="menuitem"
          :href="item.href"
          :tabindex="idx === activeMenuIndex ? 0 : -1"
          @click="controller?.selectItem(item, true)"
        >
          <span>{{ item.label }}</span>
          <span v-if="item.badge" class="overflow-list-badge">{{ item.badge }}</span>
        </a>
        <button
          v-else
          type="button"
          class="overflow-list-menu-item"
          role="menuitem"
          :disabled="item.disabled"
          :aria-disabled="item.disabled ? 'true' : undefined"
          :tabindex="idx === activeMenuIndex ? 0 : -1"
          @click="controller?.selectItem(item, true)"
        >
          <span>{{ item.label }}</span>
          <span v-if="item.badge" class="overflow-list-badge">{{ item.badge }}</span>
        </button>
      </template>
    </div>
  </div>
</template>
