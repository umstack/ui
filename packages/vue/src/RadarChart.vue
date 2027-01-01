<script setup lang="ts">
import { radarChartView } from '@umstack/core'
import type { ChartExportFormat, RadarChartOptions } from '@umstack/core'
import ChartShapeFrame from './ChartShapeFrame.vue'
import { useI18n } from './i18n.js'
import '@umstack/core/css/radar-chart'

const props = defineProps<RadarChartOptions>()
const emit = defineEmits<{ export: [format: ChartExportFormat, filename: string] }>()
const contextI18n = useI18n()
const create = (id: string, width?: number) => {
  const i18n = props.i18n ?? contextI18n.value
  return radarChartView({ ...props, i18n, locale: props.locale ?? i18n.locale }, id, width)
}
</script>
<template>
  <ChartShapeFrame :create="create" @export="(f, n) => emit('export', f, n)" />
</template>
