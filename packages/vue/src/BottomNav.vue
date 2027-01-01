<script setup lang="ts">
import '@umstack/core/css/bottom-nav'
import { computed, ref } from 'vue'
import {
  acceptsSelection,
  handleBottomNavKeyDown,
  resolveBottomNavValue,
  safeNavigationHref,
  type BottomNavItem,
  type BottomNavPosition,
} from '@umstack/core'
import { useI18n } from './i18n.js'

export interface BottomNavProps {
  items: readonly BottomNavItem[]
  label?: string
  value?: string
  defaultValue?: string
  position?: BottomNavPosition
}

const props = withDefaults(defineProps<BottomNavProps>(), {
  position: 'sticky',
})

const emit = defineEmits<{
  'update:value': [value: string]
  select: [value: string, item: BottomNavItem, event: Event]
}>()

const i18n = useI18n()
const internalValue = ref<string | undefined>(props.defaultValue)
const activeValue = computed(() => resolveBottomNavValue(props.items, props.value, internalValue.value))

function handleClick(item: BottomNavItem, event: MouseEvent) {
  if (!acceptsSelection(event, item.disabled)) return
  if (props.value === undefined) internalValue.value = item.value
  emit('update:value', item.value)
  emit('select', item.value, item, event)
}
</script>

<template>
  <nav
    class="bottom-nav"
    :aria-label="label ?? i18n.t('navigation.bottom', 'Bottom navigation')"
    :data-position="position"
    @keydown="handleBottomNavKeyDown($event, $event.currentTarget as HTMLElement)"
  >
    <ul class="bottom-nav-list">
      <li v-for="item in items" :key="item.value" class="bottom-nav-entry">
        <a
          v-if="item.href !== undefined"
          class="bottom-nav-item"
          :href="item.disabled ? undefined : safeNavigationHref(item.href)"
          :data-value="item.value"
          :data-active="!item.disabled && item.value === activeValue ? 'true' : undefined"
          :data-disabled="item.disabled ? 'true' : undefined"
          :aria-current="!item.disabled && item.value === activeValue ? 'page' : undefined"
          :aria-disabled="item.disabled ? 'true' : undefined"
          :tabindex="item.disabled ? -1 : undefined"
          @click="handleClick(item, $event)"
        >
          <span class="bottom-nav-icon-wrap">
            <svg v-if="item.icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path :d="item.icon" />
            </svg>
            <span v-if="item.badge !== undefined && item.badge !== ''" class="bottom-nav-badge" aria-hidden="true">{{ item.badge }}</span>
          </span>
          <span class="bottom-nav-label">{{ item.label }}</span>
          <span v-if="item.badge !== undefined && item.badge !== ''" class="bottom-nav-sr"> ({{ item.badgeLabel ?? String(item.badge) }})</span>
        </a>
        <button
          v-else
          type="button"
          class="bottom-nav-item"
          :data-value="item.value"
          :data-active="!item.disabled && item.value === activeValue ? 'true' : undefined"
          :data-disabled="item.disabled ? 'true' : undefined"
          :aria-current="!item.disabled && item.value === activeValue ? 'page' : undefined"
          :aria-disabled="item.disabled ? 'true' : undefined"
          :disabled="Boolean(item.disabled)"
          @click="handleClick(item, $event)"
        >
          <span class="bottom-nav-icon-wrap">
            <svg v-if="item.icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path :d="item.icon" />
            </svg>
            <span v-if="item.badge !== undefined && item.badge !== ''" class="bottom-nav-badge" aria-hidden="true">{{ item.badge }}</span>
          </span>
          <span class="bottom-nav-label">{{ item.label }}</span>
          <span v-if="item.badge !== undefined && item.badge !== ''" class="bottom-nav-sr"> ({{ item.badgeLabel ?? String(item.badge) }})</span>
        </button>
      </li>
    </ul>
  </nav>
</template>
