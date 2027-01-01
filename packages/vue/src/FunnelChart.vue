<script setup lang="ts">
import { funnelChartView } from '@umstack/core'
import type { ChartExportFormat, FunnelChartOptions } from '@umstack/core'
import ChartShapeFrame from './ChartShapeFrame.vue'
import { useI18n } from './i18n.js'
import '@umstack/core/css/funnel-chart'

const props = withDefaults(defineProps<FunnelChartOptions>(), { showPercentages: true })
const emit = defineEmits<{ export: [format: ChartExportFormat, filename: string] }>()
const i18n = useI18n()
const create = (id: string, width?: number) => funnelChartView({ ...props, i18n: props.i18n ?? i18n.value }, id, width)
</script>
<template>
  <ChartShapeFrame :create="create" @export="(f, n) => emit('export', f, n)" />
</template>
