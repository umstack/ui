<script setup lang="ts">
import { sunburstChartView } from '@umstack/core'
import type { ChartExportFormat, SunburstChartOptions } from '@umstack/core'
import ChartShapeFrame from './ChartShapeFrame.vue'
import { useI18n } from './i18n.js'
import '@umstack/core/css/sunburst-chart'

const props = defineProps<SunburstChartOptions>()
const emit = defineEmits<{ export: [format: ChartExportFormat, filename: string] }>()
const contextI18n = useI18n()
const create = (id: string) => {
  const i18n = props.i18n ?? contextI18n.value
  return sunburstChartView({ ...props, i18n, locale: props.locale ?? i18n.locale }, id)
}
</script>
<template>
  <ChartShapeFrame :create="create" @export="(f, n) => emit('export', f, n)" />
</template>
