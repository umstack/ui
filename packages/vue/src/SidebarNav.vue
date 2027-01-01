<script setup lang="ts">
import { computed, onMounted, onUpdated, ref, watch } from 'vue'
import { sidebarNavToggleLabel, syncSidebarNavTitles } from '@umstack/core'
import type { SidebarNavProps } from './layout-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/sidebar-nav'

const props = withDefaults(defineProps<SidebarNavProps>(), {
  collapsed: undefined,
  defaultCollapsed: false,
  collapsible: false,
})
const emit = defineEmits<{
  'update:collapsed': [collapsed: boolean]
  collapsedChange: [collapsed: boolean]
}>()

const internalCollapsed = ref(Boolean(props.defaultCollapsed))
const resolvedCollapsed = computed(() => (props.collapsed !== undefined ? props.collapsed : internalCollapsed.value))
const i18n = useI18n()
const toggleLabel = computed(() => sidebarNavToggleLabel(resolvedCollapsed.value, {
  collapseLabel: props.collapseLabel,
  expandLabel: props.expandLabel,
}, i18n.value))
const navRef = ref<HTMLElement | null>(null)

function syncTitles() {
  syncSidebarNavTitles(navRef.value, resolvedCollapsed.value)
}

onMounted(syncTitles)
onUpdated(syncTitles)
watch(resolvedCollapsed, syncTitles)

function handleToggle() {
  const next = !resolvedCollapsed.value
  if (props.collapsed === undefined) internalCollapsed.value = next
  emit('update:collapsed', next)
  emit('collapsedChange', next)
}
</script>

<template>
  <nav
    ref="navRef"
    class="sidebar-nav"
    :aria-label="label"
    :data-collapsible="collapsible ? 'true' : undefined"
    :data-collapsed="resolvedCollapsed ? 'true' : undefined"
  >
    <button
      v-if="collapsible"
      type="button"
      class="sidebar-nav-toggle"
      :aria-expanded="!resolvedCollapsed"
      :aria-label="toggleLabel"
      @click="handleToggle"
    >
      <svg class="um-mirror-rtl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <polyline points="15 18 9 12 15 6" />
      </svg>
    </button>
    <slot />
  </nav>
</template>
