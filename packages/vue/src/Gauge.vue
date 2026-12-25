<script setup lang="ts">
import { gaugeView } from '@umstack/core'
import type { GaugeOptions } from '@umstack/core'
import ChartShapeFrame from './ChartShapeFrame.vue'
import '@umstack/core/css/gauge'

const props = defineProps<GaugeOptions>()
const emit = defineEmits<{ export: [format: 'svg' | 'png' | 'csv', filename: string] }>()
const create = (id: string) => gaugeView(props, id)
</script>
<template>
  <ChartShapeFrame :create="create" @export="(f, n) => emit('export', f, n)" />
</template>
