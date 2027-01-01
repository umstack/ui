<script setup lang="ts">
import { interactiveChartView } from '@umstack/core'
import type { ChartExportFormat, ChartZoomViewport, InteractiveChartOptions } from '@umstack/core'
import ChartShapeFrame from './ChartShapeFrame.vue'
import { useI18n } from './i18n.js'
import '@umstack/core/css/interactive-chart'

// Vue reads an absent boolean prop as false.
const props = withDefaults(defineProps<InteractiveChartOptions>(), { zeroBaseline: true, secondaryZeroBaseline: true })
const emit = defineEmits<{ export: [format: ChartExportFormat, filename: string] }>()
const i18n = useI18n()
const create = (id: string, width?: number, zoom?: ChartZoomViewport) => interactiveChartView({ ...props, i18n: props.i18n ?? i18n.value }, id, width, zoom)
</script>
<template>
  <ChartShapeFrame :create="create" @export="(f, n) => emit('export', f, n)" />
</template>
