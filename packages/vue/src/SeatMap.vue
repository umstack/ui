<script setup lang="ts">
import { SeatMapController } from '@umstack/core'
import type { SeatMapItem, SeatMapOptions } from '@umstack/core'
import type { SeatMapProps } from './seat-map-types.js'
import { useView, ViewRoot } from './use-view.js'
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
const content = useView<SeatMapProps, SeatMapOptions>(props, {
  onSelectionChange(ids, items) { emit('update:selectedIds', ids); emit('selectionChange', ids, items) },
  onItemAction(item) { emit('itemAction', item) },
}, SeatMapController)
</script>

<template>
  <ViewRoot :binding="content" class="seat-map" :aria-label="label" />
</template>
