<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { SeatMapController } from '@umstack/core'
import type { SeatMapItem, SeatMapOptions } from '@umstack/core'
import type { SeatMapProps } from './seat-map-types.js'
import { useServerView } from './server-view.js'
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

const options = (): SeatMapOptions => ({
  ...props,
  onSelectionChange(ids, items) { emit('update:selectedIds', ids); emit('selectionChange', ids, items) },
  onItemAction(item) { emit('itemAction', item) },
})
const server = useServerView(() => new SeatMapController(null, options))
onMounted(() => {
  controller = new SeatMapController(root.value!, options)
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="seat-map" v-bind="server?.attributes" :aria-label="label" v-html="server?.html"></section>
</template>
