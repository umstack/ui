<script setup lang="ts">
import '@umstack/core/css/tabs'
import { computed, inject } from 'vue'
import { tabsBaseIdKey } from './tabs-context.js'

const props = withDefaults(defineProps<{
  tabId: string
  selected?: boolean
  disabled?: boolean
}>(), {})

const baseId = inject(tabsBaseIdKey, null)
const encodedKey = computed(() => encodeURIComponent(props.tabId))
const resolvedTabId = computed(() =>
  baseId ? `${baseId.value}-tab-${encodedKey.value}` : `tab-${encodedKey.value}`,
)
const resolvedPanelId = computed(() =>
  baseId ? `${baseId.value}-panel-${encodedKey.value}` : `panel-${encodedKey.value}`,
)
</script>

<template>
  <button
    type="button"
    class="tab"
    role="tab"
    :id="resolvedTabId"
    :aria-selected="props.selected ? 'true' : 'false'"
    :aria-controls="resolvedPanelId"
    :data-key="props.tabId"
    :data-selected="props.selected ? 'true' : undefined"
    :data-disabled="props.disabled ? 'true' : undefined"
    :disabled="props.disabled"
    :tabindex="props.selected ? 0 : -1"
  >
    <slot />
  </button>
</template>
