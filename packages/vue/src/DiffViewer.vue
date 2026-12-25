<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { DiffViewerController } from '@umstack/core'
import type { DiffViewerResult, DiffViewerView } from '@umstack/core'
import type { DiffViewerProps } from './diff-viewer-types.js'
import '@umstack/core/css/diff-viewer'

const props = defineProps<DiffViewerProps>()
const emit = defineEmits<{ 'update:view': [view: DiffViewerView]; viewChange: [view: DiffViewerView]; compare: [result: DiffViewerResult] }>()
const root = ref<HTMLElement>()
let controller: DiffViewerController | undefined

onMounted(() => {
  controller = new DiffViewerController(root.value!, () => ({
    ...props,
    onViewChange(view) {
      emit('update:view', view)
      emit('viewChange', view)
    },
    onCompare(result) { emit('compare', result) },
  }))
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <!-- The controller fills the element. -->
  <section ref="root" class="diff-viewer" :aria-label="label"></section>
</template>
