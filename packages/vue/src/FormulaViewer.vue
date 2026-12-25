<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { FormulaViewerController } from '@umstack/core'
import type { FormulaViewerProps } from './code-and-text-types.js'
import '@umstack/core/css/formula-viewer'

const props = withDefaults(defineProps<FormulaViewerProps>(), {
  showCopyButton: undefined,
  showSourceToggle: undefined,
})
const emit = defineEmits<{ copy: [formula: string] }>()
const root = ref<HTMLSpanElement>()
let controller: FormulaViewerController | undefined

onMounted(() => {
  controller = new FormulaViewerController(root.value!, () => ({
    ...props,
    onCopy(formula) { emit('copy', formula) },
  }))
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <span ref="root" class="formula-viewer" :aria-label="label"></span>
</template>
