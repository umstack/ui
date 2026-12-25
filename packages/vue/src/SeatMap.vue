<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { SeatMapController } from '@umstack/core'
import type { SeatMapItem } from '@umstack/core'
import type { SeatMapProps } from './seat-map-types.js'
import '@umstack/core/css/seat-map'

const props = withDefaults(defineProps<SeatMapProps>(), {
  required: undefined,
  disabled: undefined,
  readOnly: undefined,
  showLegend: undefined,
  showZoom: undefined,
})
const emit = defineEmits<{
  'update:selectedIds': [ids: string[]]
  selectionChange: [ids: string[], items: SeatMapItem[]]
  itemAction: [item: SeatMapItem]
}>()
const root = ref<HTMLElement>()
let controller: SeatMapController | undefined

onMounted(() => {
  controller = new SeatMapController(root.value!, () => ({
    ...props,
    onSelectionChange(ids, items) { emit('update:selectedIds', ids); emit('selectionChange', ids, items) },
    onItemAction(item) { emit('itemAction', item) },
  }))
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="seat-map" :aria-label="label"></section>
</template>
