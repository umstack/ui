<script setup lang="ts">
import { LogViewerController } from '@umstack/core'
import type { LogLevel, LogViewerOptions } from '@umstack/core'
import type { LogViewerProps } from './code-and-text-types.js'
import { useView, ViewRoot } from './use-view.js'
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
const view = useView<LogViewerProps, LogViewerOptions>(props, {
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
}, LogViewerController)
</script>

<template>
  <ViewRoot :binding="view" class="log-viewer" :aria-label="label" />
</template>
