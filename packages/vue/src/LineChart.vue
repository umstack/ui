<script setup lang="ts">
import { lineChartView } from '@umstack/core'
import type { LineChartOptions } from '@umstack/core'
import ChartFrame from './ChartFrame.vue'

// Vue reads an absent boolean prop as false.
const props = withDefaults(defineProps<LineChartOptions>(), { zeroBaseline: true })
const create = (id: string, width?: number) => lineChartView(props, id, width)
</script>
<template>
  <ChartFrame :create="create" />
</template>
