<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { PivotTableController } from '@umstack/core'
import type { PivotAggregatorName, PivotCellSelection, PivotSort } from '@umstack/core'
import type { PivotTableProps } from './pivot-table-types.js'
import '@umstack/core/css/pivot-table'

const props = withDefaults(defineProps<PivotTableProps>(), {
  showRowTotals: undefined,
  showColumnTotals: undefined,
  showAggregatorControl: undefined,
  virtualized: undefined,
})
const emit = defineEmits<{
  'update:aggregator': [aggregator: PivotAggregatorName]
  aggregatorChange: [aggregator: PivotAggregatorName]
  'update:sort': [sort: PivotSort | null]
  sortChange: [sort: PivotSort | null]
  'update:expandedKeys': [keys: string[]]
  expandedChange: [keys: string[]]
  cellSelect: [cell: PivotCellSelection]
}>()
const root = ref<HTMLElement>()
let controller: PivotTableController | undefined

onMounted(() => {
  controller = new PivotTableController(root.value!, () => ({
    ...props,
    onAggregatorChange(aggregator) { emit('update:aggregator', aggregator); emit('aggregatorChange', aggregator) },
    onSortChange(sort) { emit('update:sort', sort); emit('sortChange', sort) },
    onExpandedChange(keys) { emit('update:expandedKeys', keys); emit('expandedChange', keys) },
    onCellSelect(cell) { emit('cellSelect', cell) },
  }))
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="pivot-table" :aria-label="label"></section>
</template>
