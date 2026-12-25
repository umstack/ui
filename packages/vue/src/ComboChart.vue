<script setup lang="ts">
import { comboChartView } from '@umstack/core'
import type { ComboChartOptions } from '@umstack/core'
import ChartFrame from './ChartFrame.vue'

// Vue reads an absent boolean prop as false.
const props = withDefaults(defineProps<ComboChartOptions>(), { zeroBaseline: true, secondaryZeroBaseline: true })
const create = (id: string, width?: number) => comboChartView(props, id, width)
</script>
<template>
  <ChartFrame :create="create" />
</template>
