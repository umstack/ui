<script setup lang="ts">
import { areaChartView } from '@umstack/core'
import type { AreaChartOptions } from '@umstack/core'
import ChartFrame from './ChartFrame.vue'

// Vue reads an absent boolean prop as false.
const props = withDefaults(defineProps<AreaChartOptions>(), { zeroBaseline: true })
const create = (id: string, width?: number) => areaChartView(props, id, width)
</script>
<template>
  <ChartFrame :create="create" />
</template>
