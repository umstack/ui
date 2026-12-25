<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { JsonViewerController } from '@umstack/core'
import type { JsonViewerProps } from './code-and-text-types.js'
import '@umstack/core/css/json-viewer'

const props = withDefaults(defineProps<JsonViewerProps>(), {
  searchable: undefined,
  copyable: undefined,
  sortKeys: undefined,
})
const emit = defineEmits<{
  'update:expandedPaths': [paths: string[]]
  expandedPathsChange: [paths: string[]]
  copy: [json: string]
}>()
const root = ref<HTMLElement>()
let controller: JsonViewerController | undefined

onMounted(() => {
  controller = new JsonViewerController(root.value!, () => ({
    ...props,
    onExpandedPathsChange(paths) {
      emit('update:expandedPaths', paths)
      emit('expandedPathsChange', paths)
    },
    onCopy(json) { emit('copy', json) },
  }))
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="json-viewer" :aria-label="label"></section>
</template>
