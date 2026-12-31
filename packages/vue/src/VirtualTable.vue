<script setup lang="ts">
import { VirtualTableController } from '@umstack/core'
import type { VirtualTableOptions, VirtualTableRange, VirtualTableRow, VirtualTableSort } from '@umstack/core'
import type { VirtualTableProps } from './virtual-table-types.js'
import { useView, ViewRoot } from './use-view.js'
import '@umstack/core/css/virtual-table'

const props = withDefaults(defineProps<VirtualTableProps>(), { manualSort: undefined })
const emit = defineEmits<{
  'update:sort': [sort: VirtualTableSort]
  sortChange: [sort: VirtualTableSort]
  'update:selectedKeys': [keys: string[]]
  selectionChange: [keys: string[]]
  rowAction: [key: string, row: VirtualTableRow]
  rangeChange: [range: VirtualTableRange]
}>()
const content = useView<VirtualTableProps, VirtualTableOptions>(props, {
  onSortChange(sort) { emit('update:sort', sort); emit('sortChange', sort) },
  onSelectionChange(keys) { emit('update:selectedKeys', keys); emit('selectionChange', keys) },
  onRowAction(key, row) { emit('rowAction', key, row) },
  onRangeChange(range) { emit('rangeChange', range) },
}, VirtualTableController)
</script>

<template>
  <ViewRoot :binding="content" class="table-root virtual-table" :aria-label="label" />
</template>
