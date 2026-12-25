<script setup lang="ts">
import { donutChartView } from '@umstack/core'
import type { DonutChartOptions } from '@umstack/core'
import ChartFrame from './ChartFrame.vue'

const props = defineProps<DonutChartOptions>()
const create = (id: string) => donutChartView(props, id)
</script>
<template>
  <ChartFrame :create="create" />
</template>
