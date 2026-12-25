<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { LogViewerController } from '@umstack/core'
import type { LogLevel } from '@umstack/core'
import type { LogViewerProps } from './code-and-text-types.js'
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
const root = ref<HTMLElement>()
let controller: LogViewerController | undefined

onMounted(() => {
  controller = new LogViewerController(root.value!, () => ({
    ...props,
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
  }))
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="log-viewer" :aria-label="label"></section>
</template>
