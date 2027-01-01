<script setup lang="ts">
import { sankeyChartView } from '@umstack/core'
import type { ChartExportFormat, ChartZoomViewport, SankeyChartOptions } from '@umstack/core'
import ChartShapeFrame from './ChartShapeFrame.vue'
import { useI18n } from './i18n.js'
import '@umstack/core/css/sankey-chart'

const props = defineProps<SankeyChartOptions>()
const emit = defineEmits<{ export: [format: ChartExportFormat, filename: string] }>()
const contextI18n = useI18n()
const create = (id: string, width?: number, zoom?: ChartZoomViewport) => {
  const i18n = props.i18n ?? contextI18n.value
  return sankeyChartView({ ...props, i18n, locale: props.locale ?? i18n.locale }, id, width, zoom)
}
</script>
<template>
  <ChartShapeFrame :create="create" @export="(f, n) => emit('export', f, n)" />
</template>
