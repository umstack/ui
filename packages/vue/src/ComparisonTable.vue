<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ComparisonTableController } from '@umstack/core'
import type { ComparisonColumn, ComparisonTableOptions } from '@umstack/core'
import type { ComparisonTableProps } from './comparison-table-types.js'
import { useServerView } from './server-view.js'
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
const root = ref<HTMLElement>()
let controller: ComparisonTableController | undefined

const options = (): ComparisonTableOptions => ({
  ...props,
  onDifferencesOnlyChange(val) { emit('update:differencesOnly', val); emit('differencesOnlyChange', val) },
  onColumnAction(columnKey, column) { emit('columnAction', columnKey, column) },
})
const server = useServerView(() => new ComparisonTableController(null, options))
onMounted(() => {
  controller = new ComparisonTableController(root.value!, options)
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="comparison-table" v-bind="server?.attributes" :aria-label="label" v-html="server?.html"></section>
</template>
