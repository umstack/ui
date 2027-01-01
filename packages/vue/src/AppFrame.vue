<script setup lang="ts">
import '@umstack/core/css/app-frame'
import { computed, onMounted, onUnmounted, onUpdated, ref, useSlots, watch } from 'vue'
import { AppFrameController, resolveAppFrameLabels, type AppFrameLabels, type I18nContextValue } from '@umstack/core'
import { useI18n } from './i18n.js'

export interface AppFrameProps {
  label?: string
  mainId?: string
  sidebarLabel?: string
  sidebarCollapsed?: boolean
  defaultSidebarCollapsed?: boolean
  collapsible?: boolean
  mobileMenuOpen?: boolean
  defaultMobileMenuOpen?: boolean
  labels?: Partial<AppFrameLabels>
  /** Texts and locale of this component. Default: the nearest locale provider. */
  i18n?: I18nContextValue
  skipLink?: boolean
}

const props = withDefaults(defineProps<AppFrameProps>(), {
  mainId: 'um-app-main',
  sidebarCollapsed: undefined,
  defaultSidebarCollapsed: false,
  collapsible: false,
  mobileMenuOpen: undefined,
  defaultMobileMenuOpen: false,
  skipLink: true,
})

const emit = defineEmits<{
  'update:sidebarCollapsed': [collapsed: boolean]
  sidebarCollapsedChange: [collapsed: boolean]
  'update:mobileMenuOpen': [open: boolean]
  mobileMenuOpenChange: [open: boolean]
}>()

const slots = useSlots()
const i18n = useI18n()
const names = computed(() => resolveAppFrameLabels(props.labels, props.i18n ?? i18n.value))
const internalCollapsed = ref(Boolean(props.defaultSidebarCollapsed))
const resolvedCollapsed = computed(() => (props.sidebarCollapsed !== undefined ? props.sidebarCollapsed : internalCollapsed.value))
const internalMobileOpen = ref(Boolean(props.defaultMobileMenuOpen))
const resolvedMobileOpen = computed(() => (props.mobileMenuOpen !== undefined ? props.mobileMenuOpen : internalMobileOpen.value))
const hasSidebar = computed(() => Boolean(slots.sidebar))
const hasHeader = computed(() => Boolean(slots.header) || hasSidebar.value)
const rootRef = ref<HTMLDivElement | null>(null)
let controller: AppFrameController | undefined

function setCollapsed(next: boolean) {
  if (props.sidebarCollapsed === undefined) internalCollapsed.value = next
  emit('update:sidebarCollapsed', next)
  emit('sidebarCollapsedChange', next)
}

function setMobileOpen(next: boolean) {
  if (props.mobileMenuOpen === undefined) internalMobileOpen.value = next
  emit('update:mobileMenuOpen', next)
  emit('mobileMenuOpenChange', next)
}

onMounted(() => {
  if (!rootRef.value) return
  controller = new AppFrameController(rootRef.value, () => resolvedMobileOpen.value, () => setMobileOpen(false))
  controller.connect()
})
onUpdated(() => controller?.sync())
watch([resolvedCollapsed, resolvedMobileOpen], () => controller?.sync())
onUnmounted(() => {
  controller?.disconnect()
  controller = undefined
})
</script>

<template>
  <div
    ref="rootRef"
    class="app-frame"
    :role="label ? 'group' : undefined"
    :aria-label="label"
    :data-sidebar-collapsed="resolvedCollapsed ? 'true' : undefined"
    :data-mobile-open="resolvedMobileOpen ? 'true' : undefined"
    :data-no-sidebar="!hasSidebar ? 'true' : undefined"
  >
    <a v-if="skipLink" class="app-frame-skip" :href="`#${mainId}`">{{ names.skipToContent }}</a>
    <header v-if="hasHeader" class="app-frame-header">
      <button
        v-if="hasSidebar"
        type="button"
        class="app-frame-menu-toggle"
        :aria-expanded="resolvedMobileOpen"
        :aria-label="resolvedMobileOpen ? names.closeMenu : names.openMenu"
        @click="setMobileOpen(!resolvedMobileOpen)"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>
      <div class="app-frame-header-content"><slot name="header" /></div>
    </header>
    <button
      v-if="hasSidebar"
      type="button"
      class="app-frame-backdrop"
      tabindex="-1"
      :aria-label="names.closeMenu"
      @click="setMobileOpen(false)"
    />
    <aside v-if="hasSidebar" class="app-frame-sidebar" :aria-label="sidebarLabel ?? names.sidebarNavigation">
      <div v-if="collapsible || resolvedMobileOpen" class="app-frame-sidebar-bar">
        <button
          v-if="collapsible"
          type="button"
          class="app-frame-sidebar-toggle"
          :aria-expanded="!resolvedCollapsed"
          :aria-label="resolvedCollapsed ? names.expandSidebar : names.collapseSidebar"
          @click="setCollapsed(!resolvedCollapsed)"
        >
          <svg class="um-mirror-rtl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        <button
          type="button"
          class="app-frame-drawer-close"
          :aria-label="names.closeMenu"
          @click="setMobileOpen(false)"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
      </div>
      <div class="app-frame-sidebar-content"><slot name="sidebar" /></div>
    </aside>
    <main :id="mainId" class="app-frame-main" tabindex="-1"><slot /></main>
    <div v-if="$slots.aside" class="app-frame-aside"><slot name="aside" /></div>
    <div v-if="$slots.bottomNav" class="app-frame-bottom"><slot name="bottomNav" /></div>
  </div>
</template>
