<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { FlowDiagramController } from '@umstack/core'
import type { FlowNode } from '@umstack/core'
import type { FlowDiagramProps } from './flow-diagram-types.js'
import '@umstack/core/css/flow-diagram'

const props = withDefaults(defineProps<FlowDiagramProps>(), {
  showSummary: undefined,
  showDetails: undefined,
  disabled: undefined,
})
const emit = defineEmits<{
  'update:selectedNodeId': [nodeId: string | null]
  select: [nodeId: string | null, node: FlowNode | null]
  nodeAction: [node: FlowNode]
}>()
const root = ref<HTMLElement>()
let controller: FlowDiagramController | undefined

onMounted(() => {
  controller = new FlowDiagramController(root.value!, () => ({
    ...props,
    onSelect(nodeId, node) { emit('update:selectedNodeId', nodeId); emit('select', nodeId, node) },
    onNodeAction(node) { emit('nodeAction', node) },
  }))
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="flow-diagram" :aria-label="label"></section>
</template>
