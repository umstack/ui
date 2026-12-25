<script setup lang="ts">
import { LogViewerController, logViewerView } from '@umstack/core'
import type { LogLevel, LogViewerOptions } from '@umstack/core'
import type { LogViewerProps } from './code-and-text-types.js'
import { useView, ViewContent } from './use-view.js'
import '@umstack/core/css/log-viewer'

const props = withDefaults(defineProps<LogViewerProps>(), {
  follow: undefined,
  defaultFollow: undefined,
  showLineNumbers: undefined,
  showTimestamps: undefined,
  wrapLines: undefined,
  hideCopyButton: undefined,
})
const emit = defineEmits<{
  'update:levels': [levels: LogLevel[]]
  levelsChange: [levels: LogLevel[]]
  'update:query': [query: string]
  queryChange: [query: string]
  'update:follow': [follow: boolean]
  followChange: [follow: boolean]
  copy: [text: string]
}>()
const { view, setRoot } = useView<LogViewerProps, LogViewerOptions>(props, {
  onLevelsChange(levels) {
    emit('update:levels', levels)
    emit('levelsChange', levels)
  },
  onQueryChange(query) {
    emit('update:query', query)
    emit('queryChange', query)
  },
  onFollowChange(follow) {
    emit('update:follow', follow)
    emit('followChange', follow)
  },
  onCopy(text) { emit('copy', text) },
}, logViewerView, LogViewerController)
</script>

<template>
  <section :ref="setRoot" class="log-viewer" :aria-label="label" v-bind="view.attributes"><ViewContent :nodes="view.children" /></section>
</template>
