<script setup lang="ts">
import { barChartView } from '@umstack/core'
import type { BarChartOptions } from '@umstack/core'
import ChartFrame from './ChartFrame.vue'

const props = defineProps<BarChartOptions>()
const create = (id: string, width?: number) => barChartView(props, id, width)
</script>
<template>
  <ChartFrame :create="create" />
</template>
