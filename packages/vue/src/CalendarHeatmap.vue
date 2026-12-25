<script setup lang="ts">
import { calendarHeatmapView } from '@umstack/core'
import type { CalendarHeatmapOptions } from '@umstack/core'
import ChartFrame from './ChartFrame.vue'

const props = defineProps<CalendarHeatmapOptions>()
const create = (id: string, width?: number) => calendarHeatmapView(props, id, width)
</script>
<template>
  <ChartFrame :create="create" />
</template>
