<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { FileViewerController, fileViewerDownloadIcon } from '@umstack/core'
import type { FileViewerError } from '@umstack/core'
import type { FileViewerProps } from './file-viewer-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/file-viewer'

const props = defineProps<FileViewerProps>()
const emit = defineEmits<{ 'update:index': [index: number]; indexChange: [index: number]; fileError: [error: FileViewerError] }>()

const root = ref<HTMLElement>()
const i18n = useI18n()
const version = ref(0)
const controller = new FileViewerController({ ...props, i18n: props.i18n ?? i18n.value })
const view = computed(() => {
  version.value
  controller.sync({ ...props, i18n: props.i18n ?? i18n.value })
  return controller.view
})

let disconnect = () => {}
onMounted(() => {
  disconnect = controller.connect(root.value!, {
    onIndexChange: index => {
      emit('update:index', index)
      emit('indexChange', index)
    },
    onFileError: error => emit('fileError', error),
    render: () => { version.value++ },
  })
})
watch(view, () => controller.update(), { flush: 'post' })
onBeforeUnmount(() => disconnect())
</script>

<template>
  <section ref="root" class="file-viewer" :aria-label="view.label" :data-status="view.status">
    <div class="file-viewer-header">
      <div class="file-viewer-title">
        <bdi class="file-viewer-name">{{ view.name }}</bdi>
        <span class="file-viewer-meta">{{ view.meta }}</span>
      </div>
      <div class="file-viewer-tools" role="group" :aria-label="view.toolsLabel">
        <button
          v-for="tool in view.tools"
          :key="tool.action"
          type="button"
          class="file-viewer-tool"
          :data-file-action="tool.action"
          :aria-label="tool.label"
          :title="tool.label"
          :aria-disabled="tool.disabled ? 'true' : undefined"
        >
          <svg v-if="tool.icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path :d="tool.icon" /></svg>
          <template v-else>{{ tool.text }}</template>
        </button>
        <a
          v-if="view.download"
          class="file-viewer-tool"
          data-file-action="download"
          :href="view.download.href"
          :download="view.download.name"
          :target="view.download.external ? '_blank' : undefined"
          :rel="view.download.external ? 'noopener noreferrer' : undefined"
          :aria-label="view.download.label"
          :title="view.download.label"
          :aria-disabled="view.download.busy || !view.download.href ? 'true' : undefined"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path :d="fileViewerDownloadIcon" /></svg>
        </a>
      </div>
    </div>
    <div class="file-viewer-body">
      <div class="file-viewer-stage"></div>
      <div v-if="view.message" class="file-viewer-message">
        <p>{{ view.message }}</p>
        <button v-if="view.retry" type="button" class="file-viewer-retry" data-file-action="retry">{{ view.retry }}</button>
      </div>
    </div>
    <p v-if="view.notice" class="file-viewer-notice">{{ view.notice }}</p>
    <p class="file-viewer-status" role="status">{{ view.announcement }}</p>
  </section>
</template>
