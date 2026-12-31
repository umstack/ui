<script setup lang="ts">
import { histogramView } from '@umstack/core'
import type { ChartExportFormat, ChartZoomViewport, HistogramOptions } from '@umstack/core'
import ChartShapeFrame from './ChartShapeFrame.vue'
import '@umstack/core/css/histogram'

const props = defineProps<HistogramOptions>()
const emit = defineEmits<{ export: [format: ChartExportFormat, filename: string] }>()
const create = (id: string, width?: number, zoom?: ChartZoomViewport) => histogramView(props, id, width, zoom)
</script>
<template>
  <ChartShapeFrame :create="create" @export="(f, n) => emit('export', f, n)" />
</template>
