<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { FlowDiagramController } from '@umstack/core'
import type { FlowDiagramOptions, FlowNode } from '@umstack/core'
import type { FlowDiagramProps } from './flow-diagram-types.js'
import { useServerView } from './server-view.js'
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

const options = (): FlowDiagramOptions => ({
  ...props,
  onSelect(nodeId, node) { emit('update:selectedNodeId', nodeId); emit('select', nodeId, node) },
  onNodeAction(node) { emit('nodeAction', node) },
})
const server = useServerView(() => new FlowDiagramController(null, options))
onMounted(() => {
  controller = new FlowDiagramController(root.value!, options)
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="flow-diagram" v-bind="server?.attributes" :aria-label="label" v-html="server?.html"></section>
</template>
