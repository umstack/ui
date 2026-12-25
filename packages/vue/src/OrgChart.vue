<script setup lang="ts">
import { OrgChartController } from '@umstack/core'
import type { OrgChartNode, OrgChartOptions } from '@umstack/core'
import type { OrgChartProps } from './org-chart-types.js'
import { useView, ViewRoot } from './use-view.js'
import '@umstack/core/css/org-chart'

const props = defineProps<OrgChartProps>()
const emit = defineEmits<{
  'update:selectedKeys': [keys: string[]]
  selectionChange: [keys: string[]]
  'update:expandedKeys': [keys: string[]]
  expandedChange: [keys: string[]]
  action: [node: OrgChartNode]
}>()
const content = useView<OrgChartProps, OrgChartOptions>(props, {
  onSelectionChange(keys) { emit('update:selectedKeys', keys); emit('selectionChange', keys) },
  onExpandedChange(keys) { emit('update:expandedKeys', keys); emit('expandedChange', keys) },
  onAction(node) { emit('action', node) },
}, OrgChartController)
</script>

<template>
  <ViewRoot :binding="content" class="org-chart" :aria-label="label" />
</template>
