<script setup lang="ts">
import '@umstack/core/css/tab-bar'
import { computed, onMounted, onUnmounted, onUpdated, ref, watch } from 'vue'
import {
  buildTabBarView,
  resolveTabBarValue,
  TabBarController,
  type I18nContextValue,
  type TabBarItem,
  type TabBarLabels,
  type TabBarOverflowMode,
  type TabBarReorderEvent,
} from '@umstack/core'
import { useI18n } from './i18n.js'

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
  /** Texts and locale of this component. Default: the nearest locale provider. */
  i18n?: I18nContextValue
}

const props = withDefaults(defineProps<TabBarProps>(), {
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
const visibleCount = ref<number | undefined>(undefined)
const rootRef = ref<HTMLElement | null>(null)
let controller: TabBarController | undefined

const i18n = useI18n()
const options = () => ({ ...props, i18n: props.i18n ?? i18n.value })
const name = computed(() => props.label ?? options().i18n.t('tabBar.label', 'Tabs'))
const view = computed(() => buildTabBarView(
  options(),
  resolveTabBarValue(props.items, props.value, internalValue.value),
  visibleCount.value,
))

function bindController() {
  controller?.disconnect()
  controller = new TabBarController({
    root: rootRef.value!,
    getOptions: options,
    getValue: () => internalValue.value,
    setValue: value => { internalValue.value = value },
    onVisibleCountChange: count => { visibleCount.value = count },
    onMenuOpenChange: open => { menuOpen.value = open },
    onSelect: (item, event) => {
      emit('update:value', item.value)
      emit('select', item.value, item, event)
    },
    onClose: item => emit('close', item.value, item),
    onAdd: () => emit('add'),
    onReorder: event => emit('reorder', event),
  })
  controller.connect()
}

onMounted(bindController)
watch(() => view.value.isLinkNav, bindController, { flush: 'post' })
onUpdated(() => controller?.sync())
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
    :aria-label="view.isLinkNav ? name : undefined"
    :data-overflow="overflow"
  >
    <div
      class="tab-bar-list"
      :role="view.isLinkNav ? undefined : 'tablist'"
      :aria-label="view.isLinkNav ? undefined : name"
    >
      <div
        v-for="entry in view.entries"
        :key="entry.item.value"
        class="tab-bar-entry"
        :data-value="entry.item.value"
        :data-active="entry.active ? 'true' : undefined"
        :draggable="reorderable && !entry.disabled ? true : undefined"
        :hidden="entry.hidden"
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
          :aria-controls="entry.item.panelId"
          :aria-disabled="entry.disabled ? 'true' : undefined"
          :disabled="entry.disabled"
          :tabindex="entry.tabStop ? 0 : -1"
        >
          {{ entry.item.label }}
          <span v-if="entry.item.badge !== undefined && entry.item.badge !== ''" class="tab-bar-badge">{{ entry.item.badge }}</span>
        </button>
        <button
          v-if="entry.closable"
          type="button"
          class="tab-bar-close"
          :aria-label="view.labels.close(entry.item.label)"
          :aria-hidden="view.isLinkNav ? undefined : 'true'"
          :tabindex="view.isLinkNav ? undefined : -1"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>

    <div v-if="overflow === 'more'" class="tab-bar-more" :hidden="view.overflow.length === 0">
      <button type="button" class="tab-bar-more-trigger" aria-haspopup="menu" :aria-expanded="menuOpen">
        {{ view.labels.moreCount(view.overflow.length) }}
      </button>
      <div class="tab-bar-more-menu" role="menu" :aria-label="view.labels.moreMenu" :hidden="!menuOpen">
        <div v-for="entry in view.overflow" :key="entry.item.value" class="tab-bar-more-row" :data-value="entry.item.value" role="none">
          <a
            v-if="entry.item.href !== undefined"
            role="menuitem"
            class="tab-bar-more-item"
            :href="entry.href"
            :data-value="entry.item.value"
            :data-disabled="entry.disabled ? 'true' : undefined"
            :aria-disabled="entry.disabled ? 'true' : undefined"
            tabindex="-1"
          >
            {{ entry.item.label }}
            <span v-if="entry.item.badge !== undefined && entry.item.badge !== ''" class="tab-bar-badge">{{ entry.item.badge }}</span>
          </a>
          <button
            v-else
            type="button"
            role="menuitem"
            class="tab-bar-more-item"
            :data-value="entry.item.value"
            :data-disabled="entry.disabled ? 'true' : undefined"
            :aria-disabled="entry.disabled ? 'true' : undefined"
            :disabled="entry.disabled"
            tabindex="-1"
          >
            {{ entry.item.label }}
            <span v-if="entry.item.badge !== undefined && entry.item.badge !== ''" class="tab-bar-badge">{{ entry.item.badge }}</span>
          </button>
          <button
            v-if="entry.closable"
            type="button"
            class="tab-bar-close"
            :aria-label="view.labels.close(entry.item.label)"
            aria-hidden="true"
            tabindex="-1"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
    </div>

    <div v-if="view.current && (reorderable || view.closeCurrent)" class="tab-bar-actions" :data-value="view.current.item.value">
      <template v-if="reorderable">
        <button
          type="button"
          class="tab-bar-move-btn"
          data-step="-1"
          :aria-label="view.labels.movePrevious(view.current.item.label)"
          :aria-disabled="view.current.canMovePrev ? undefined : 'true'"
        >
          <svg class="um-mirror-rtl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="M15 6l-6 6 6 6" />
          </svg>
        </button>
        <button
          type="button"
          class="tab-bar-move-btn"
          data-step="1"
          :aria-label="view.labels.moveNext(view.current.item.label)"
          :aria-disabled="view.current.canMoveNext ? undefined : 'true'"
        >
          <svg class="um-mirror-rtl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </button>
      </template>
      <button v-if="view.closeCurrent" type="button" class="tab-bar-close tab-bar-close-current" :aria-label="view.labels.close(view.current.item.label)">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <path d="M18 6L6 18M6 6l12 12" />
        </svg>
      </button>
    </div>

    <button v-if="addable" type="button" class="tab-bar-add" :aria-label="view.labels.add">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
        <path d="M12 5v14M5 12h14" />
      </svg>
    </button>
  </component>
</template>
