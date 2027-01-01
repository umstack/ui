<script setup lang="ts">
import '@umstack/core/css/help-panel'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import {
  buildHelpPanelView,
  HelpPanelController,
  type I18nContextValue,
  type HelpPanelContext,
  type HelpPanelLabels,
  type HelpPanelMode,
} from '@umstack/core'
import { useI18n } from './i18n.js'

export interface HelpPanelProps {
  contexts: readonly HelpPanelContext[]
  pageKey: string
  open?: boolean
  defaultOpen?: boolean
  mode?: HelpPanelMode
  label?: string
  labels?: Partial<HelpPanelLabels>
  /** Texts and locale of this component. Default: the nearest locale provider. */
  i18n?: I18nContextValue
}

const props = withDefaults(defineProps<HelpPanelProps>(), {
  open: undefined,
  defaultOpen: true,
  mode: 'inline',
})

const emit = defineEmits<{
  'update:open': [open: boolean]
  openChange: [open: boolean]
}>()

const internalOpen = ref(Boolean(props.defaultOpen))
const resolvedOpen = computed(() => (props.open !== undefined ? props.open : internalOpen.value))
const query = ref('')
const scope = ref<'current' | 'all'>('current')
const asideRef = ref<HTMLElement | null>(null)
let controller: HelpPanelController | undefined

const i18n = useI18n()
const view = computed(() => buildHelpPanelView({ ...props, i18n: props.i18n ?? i18n.value }, query.value, scope.value))

function setOpen(next: boolean) {
  if (props.open === undefined) internalOpen.value = next
  emit('update:open', next)
  emit('openChange', next)
}

onMounted(() => {
  if (!asideRef.value) return
  controller = new HelpPanelController({
    root: asideRef.value,
    getOpen: () => resolvedOpen.value,
    requestClose: () => setOpen(false),
  })
  controller.connect()
  controller.syncContext(view.value.context, view.value.labels)
})
watch(() => view.value.context?.id, () => controller?.syncContext(view.value.context, view.value.labels))
onUnmounted(() => {
  controller?.disconnect()
  controller = undefined
})
</script>

<template>
  <aside
    ref="asideRef"
    class="help-panel"
    :aria-label="label ?? view.labels.panel"
    :data-mode="mode"
    :hidden="!resolvedOpen"
  >
    <div class="help-panel-header">
      <div class="help-panel-title-wrap">
        <h2 class="help-panel-title">{{ view.context?.title ?? view.labels.panel }}</h2>
        <p v-if="view.context?.summary" class="help-panel-summary">{{ view.context.summary }}</p>
      </div>
      <button type="button" class="help-panel-close" :aria-label="view.labels.close" @click="setOpen(false)">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M18 6L6 18M6 6l12 12" />
        </svg>
      </button>
    </div>

    <div class="help-panel-controls">
      <input
        v-model="query"
        type="search"
        class="help-panel-search"
        :aria-label="view.labels.search"
        :placeholder="view.labels.searchPlaceholder"
      />
      <div class="help-panel-scope">
        <button
          type="button"
          class="help-panel-scope-btn"
          :aria-pressed="scope === 'current' && !view.isSearching"
          @click="scope = 'current'"
        >{{ view.labels.currentPage }}</button>
        <button
          type="button"
          class="help-panel-scope-btn"
          :aria-pressed="scope === 'all' || view.isSearching"
          @click="scope = 'all'"
        >{{ view.labels.allTopics }}</button>
      </div>
    </div>

    <div class="help-panel-body">
      <p v-if="view.articles.length === 0" class="help-panel-empty">{{ view.labels.empty }}</p>
      <div v-else class="help-panel-articles">
        <details
          v-for="article in view.articles"
          :key="`${article.contextTitle ?? ''}-${article.id}`"
          class="help-panel-article"
          :open="article.defaultOpen || view.isSearching || undefined"
        >
          <summary class="help-panel-article-summary">
            {{ article.title }}
            <span v-if="article.contextTitle" class="help-panel-article-context">{{ article.contextTitle }}</span>
          </summary>
          <p class="help-panel-article-body">{{ article.body }}</p>
        </details>
      </div>

      <div v-if="view.links.length > 0 && !view.isSearching">
        <p class="help-panel-section-heading">{{ view.labels.linksHeading }}</p>
        <ul class="help-panel-links">
          <li v-for="(link, index) in view.links" :key="`${link.href}-${index}`">
            <a
              class="help-panel-link"
              :href="link.href"
              :target="link.external ? '_blank' : undefined"
              :rel="link.external ? 'noopener noreferrer' : undefined"
            >{{ link.label }}</a>
          </li>
        </ul>
      </div>

      <div v-if="view.shortcuts.length > 0 && !view.isSearching">
        <p class="help-panel-section-heading">{{ view.labels.shortcutsHeading }}</p>
        <ul class="help-panel-shortcuts">
          <li v-for="(sc, index) in view.shortcuts" :key="`${sc.keys}-${index}`" class="help-panel-shortcut">
            <span>{{ sc.label }}</span>
            <kbd class="help-panel-kbd">{{ sc.keys }}</kbd>
          </li>
        </ul>
      </div>
    </div>
  </aside>
</template>
