<script setup lang="ts">
import '@umstack/core/css/page-header'
import { computed, ref } from 'vue'
import {
  acceptsSelection,
  normalizePageHeaderLevel,
  resolvePageHeaderActiveTab,
  resolvePageHeaderBreadcrumbs,
  resolvePageHeaderTabs,
  safeNavigationHref,
  type PageHeaderBreadcrumb,
  type PageHeaderHeadingLevel,
  type PageHeaderTab,
  type PageHeaderVariant,
} from '@umstack/core'
import { useI18n } from './i18n.js'

export interface PageHeaderProps {
  title: string
  subtitle?: string
  headingLevel?: PageHeaderHeadingLevel
  backHref?: string
  backLabel?: string
  breadcrumbs?: readonly PageHeaderBreadcrumb[]
  breadcrumbsLabel?: string
  tabs?: readonly PageHeaderTab[]
  tabsLabel?: string
  activeTab?: string
  defaultActiveTab?: string
  variant?: PageHeaderVariant
  sticky?: boolean
}

const props = withDefaults(defineProps<PageHeaderProps>(), {
  headingLevel: 1,
  variant: 'bordered',
  sticky: false,
})

const emit = defineEmits<{
  'update:activeTab': [value: string]
  tabSelect: [value: string, tab: PageHeaderTab, event: Event]
}>()

const i18n = useI18n()
const internalTab = ref<string | undefined>(props.defaultActiveTab)
const resolvedTab = computed(() => resolvePageHeaderActiveTab(props.tabs, props.activeTab, internalTab.value))
const tabViews = computed(() => resolvePageHeaderTabs(props.tabs, resolvedTab.value))
const crumbs = computed(() => resolvePageHeaderBreadcrumbs(props.breadcrumbs))
const safeBack = computed(() => safeNavigationHref(props.backHref))
const headingTag = computed(() => `h${normalizePageHeaderLevel(props.headingLevel)}`)

function handleTabClick(tab: PageHeaderTab, event: MouseEvent) {
  if (!acceptsSelection(event, tab.disabled)) return
  if (props.activeTab === undefined) internalTab.value = tab.value
  emit('update:activeTab', tab.value)
  emit('tabSelect', tab.value, tab, event)
}
</script>

<template>
  <header
    class="page-header"
    :data-variant="variant"
    :data-sticky="sticky ? 'true' : undefined"
    :data-has-tabs="tabViews.length > 0 ? 'true' : 'false'"
  >
    <div v-if="safeBack || crumbs.length > 0" class="page-header-top">
      <a v-if="safeBack" class="page-header-back" :href="safeBack">
        <svg class="um-mirror-rtl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M19 12H5M12 19l-7-7 7-7" />
        </svg>
        {{ backLabel ?? i18n.t('navigation.back', 'Back') }}
      </a>
      <nav v-if="crumbs.length > 0" :aria-label="breadcrumbsLabel ?? i18n.t('breadcrumbs.label', 'Breadcrumb')">
        <ol class="page-header-breadcrumbs">
          <li
            v-for="(crumb, index) in crumbs"
            :key="`${crumb.label}-${index}`"
            class="page-header-crumb"
            :data-current="crumb.current ? 'true' : undefined"
            :aria-current="crumb.current ? 'page' : undefined"
          >
            <a v-if="crumb.href" class="page-header-crumb-link" :href="crumb.href">{{ crumb.label }}</a>
            <span v-else>{{ crumb.label }}</span>
            <span v-if="!crumb.current" class="page-header-crumb-sep" aria-hidden="true">/</span>
          </li>
        </ol>
      </nav>
    </div>

    <div class="page-header-row">
      <div class="page-header-heading">
        <div class="page-header-title-row">
          <component :is="headingTag" class="page-header-title">{{ title }}</component>
          <div v-if="$slots.badge" class="page-header-badge"><slot name="badge" /></div>
        </div>
        <p v-if="subtitle" class="page-header-subtitle">{{ subtitle }}</p>
      </div>
      <div v-if="$slots.actions" class="page-header-actions"><slot name="actions" /></div>
    </div>

    <div v-if="$slots.default" class="page-header-extra"><slot /></div>

    <nav v-if="tabViews.length > 0" class="page-header-tabs-nav" :aria-label="tabsLabel ?? i18n.t('navigation.pageSections', 'Page sections')">
      <ul class="page-header-tabs">
        <li v-for="view in tabViews" :key="view.tab.value">
          <a
            v-if="view.tab.href !== undefined"
            class="page-header-tab"
            :href="view.href"
            :data-value="view.tab.value"
            :data-active="view.active ? 'true' : undefined"
            :data-disabled="view.disabled ? 'true' : undefined"
            :aria-current="view.active ? 'page' : undefined"
            :aria-disabled="view.disabled ? 'true' : undefined"
            :tabindex="view.disabled ? -1 : undefined"
            @click="handleTabClick(view.tab, $event)"
          >
            {{ view.tab.label }}
            <span v-if="view.tab.badge !== undefined && view.tab.badge !== ''" class="page-header-tab-badge">{{ view.tab.badge }}</span>
          </a>
          <button
            v-else
            type="button"
            class="page-header-tab"
            :data-value="view.tab.value"
            :data-active="view.active ? 'true' : undefined"
            :data-disabled="view.disabled ? 'true' : undefined"
            :aria-current="view.active ? 'page' : undefined"
            :aria-disabled="view.disabled ? 'true' : undefined"
            :disabled="view.disabled"
            @click="handleTabClick(view.tab, $event)"
          >
            {{ view.tab.label }}
            <span v-if="view.tab.badge !== undefined && view.tab.badge !== ''" class="page-header-tab-badge">{{ view.tab.badge }}</span>
          </button>
        </li>
      </ul>
    </nav>
  </header>
</template>
