<script setup lang="ts">
import { PivotTableController } from '@umstack/core'
import type { PivotAggregatorName, PivotCellSelection, PivotSort, PivotTableOptions } from '@umstack/core'
import type { PivotTableProps } from './pivot-table-types.js'
import { useView, ViewRoot } from './use-view.js'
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
const content = useView<PivotTableProps, PivotTableOptions>(props, {
  onAggregatorChange(aggregator) { emit('update:aggregator', aggregator); emit('aggregatorChange', aggregator) },
  onSortChange(sort) { emit('update:sort', sort); emit('sortChange', sort) },
  onExpandedChange(keys) { emit('update:expandedKeys', keys); emit('expandedChange', keys) },
  onCellSelect(cell) { emit('cellSelect', cell) },
}, PivotTableController)
</script>

<template>
  <ViewRoot :binding="content" class="pivot-table" :aria-label="label" />
</template>
