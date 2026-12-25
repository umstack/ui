<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ComparisonTableController } from '@umstack/core'
import type { ComparisonColumn } from '@umstack/core'
import type { ComparisonTableProps } from './comparison-table-types.js'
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

onMounted(() => {
  controller = new ComparisonTableController(root.value!, () => ({
    ...props,
    onDifferencesOnlyChange(val) { emit('update:differencesOnly', val); emit('differencesOnlyChange', val) },
    onColumnAction(columnKey, column) { emit('columnAction', columnKey, column) },
  }))
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="comparison-table" :aria-label="label"></section>
</template>
