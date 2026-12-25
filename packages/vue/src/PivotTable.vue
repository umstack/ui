<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { PivotTableController } from '@umstack/core'
import type { PivotAggregatorName, PivotCellSelection, PivotSort, PivotTableOptions } from '@umstack/core'
import type { PivotTableProps } from './pivot-table-types.js'
import { useServerView } from './server-view.js'
import { useI18n } from './i18n.js'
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

const contextI18n = useI18n()
const options = (): PivotTableOptions => ({
  ...props,
  i18n: props.i18n ?? contextI18n.value,
  onAggregatorChange(aggregator) { emit('update:aggregator', aggregator); emit('aggregatorChange', aggregator) },
  onSortChange(sort) { emit('update:sort', sort); emit('sortChange', sort) },
  onExpandedChange(keys) { emit('update:expandedKeys', keys); emit('expandedChange', keys) },
  onCellSelect(cell) { emit('cellSelect', cell) },
})
const server = useServerView(() => new PivotTableController(null, options))
onMounted(() => {
  controller = new PivotTableController(root.value!, options)
  controller.connect()
})
watch(() => ({ ...props, contextI18n: contextI18n.value }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="pivot-table" v-bind="server?.attributes" :aria-label="label" v-html="server?.html"></section>
</template>
