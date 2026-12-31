<script setup lang="ts">
import { FlowDiagramController } from '@umstack/core'
import type { FlowDiagramOptions, FlowNode } from '@umstack/core'
import type { FlowDiagramProps } from './flow-diagram-types.js'
import { useView, ViewRoot } from './use-view.js'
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
const content = useView<FlowDiagramProps, FlowDiagramOptions>(props, {
  onSelect(nodeId, node) { emit('update:selectedNodeId', nodeId); emit('select', nodeId, node) },
  onNodeAction(node) { emit('nodeAction', node) },
}, FlowDiagramController)
</script>

<template>
  <ViewRoot :binding="content" class="flow-diagram" :aria-label="label" />
</template>
