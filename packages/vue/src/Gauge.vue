<script setup lang="ts">
import { gaugeView } from '@umstack/core'
import type { ChartExportFormat, GaugeOptions } from '@umstack/core'
import ChartShapeFrame from './ChartShapeFrame.vue'
import { useI18n } from './i18n.js'
import '@umstack/core/css/gauge'

const props = defineProps<GaugeOptions>()
const emit = defineEmits<{ export: [format: ChartExportFormat, filename: string] }>()
const i18n = useI18n()
const create = (id: string) => gaugeView({ ...props, i18n: props.i18n ?? i18n.value }, id)
</script>
<template>
  <ChartShapeFrame :create="create" @export="(f, n) => emit('export', f, n)" />
</template>
