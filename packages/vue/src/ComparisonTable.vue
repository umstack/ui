<script setup lang="ts">
import { ComparisonTableController } from '@umstack/core'
import type { ComparisonColumn, ComparisonTableOptions } from '@umstack/core'
import type { ComparisonTableProps } from './comparison-table-types.js'
import { useView, ViewRoot } from './use-view.js'
import '@umstack/core/css/comparison-table'

const props = withDefaults(defineProps<ComparisonTableProps>(), {
  differencesOnly: undefined,
  stickyHeader: undefined,
})
const emit = defineEmits<{
  'update:differencesOnly': [differencesOnly: boolean]
  differencesOnlyChange: [differencesOnly: boolean]
  columnAction: [columnKey: string, column: ComparisonColumn]
}>()
const content = useView<ComparisonTableProps, ComparisonTableOptions>(props, {
  onDifferencesOnlyChange(val) { emit('update:differencesOnly', val); emit('differencesOnlyChange', val) },
  onColumnAction(columnKey, column) { emit('columnAction', columnKey, column) },
}, ComparisonTableController)
</script>

<template>
  <ViewRoot :binding="content" class="comparison-table" :aria-label="label" />
</template>
