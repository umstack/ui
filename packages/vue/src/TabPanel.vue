<script setup lang="ts">
import '@umstack/core/css/tabs'
import { computed, inject } from 'vue'
import { tabsBaseIdKey } from './tabs-context.js'

const props = withDefaults(defineProps<{
  tabId: string
  hidden?: boolean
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
  <div
    class="tab-panel"
    role="tabpanel"
    :id="resolvedPanelId"
    :aria-labelledby="resolvedTabId"
    :data-key="props.tabId"
    :data-hidden="props.hidden ? 'true' : undefined"
    :hidden="props.hidden || undefined"
  >
    <slot />
  </div>
</template>
