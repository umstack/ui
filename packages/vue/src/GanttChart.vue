<script setup lang="ts">
import '@umstack/core/css/dropdown'
import '@umstack/core/css/gantt-chart'
import { GanttChartController } from '@umstack/core'
import type { GanttChartOptions, GanttScale, GanttTask, GanttTaskChangeEvent } from '@umstack/core'
import type { GanttChartProps } from './gantt-chart-types.js'
import { useView, ViewRoot } from './use-view.js'

const props = defineProps<GanttChartProps>()
const emit = defineEmits<{
  'update:scale': [scale: GanttScale]
  scaleChange: [scale: GanttScale]
  selectTask: [task: GanttTask]
  taskChange: [change: GanttTaskChangeEvent]
}>()
const content = useView<GanttChartProps, GanttChartOptions>(props, {
  onScaleChange(scale) {
    emit('update:scale', scale)
    emit('scaleChange', scale)
  },
  onSelectTask(task) { emit('selectTask', task) },
  onTaskChange(change) { emit('taskChange', change) },
}, GanttChartController)
</script>

<template>
  <ViewRoot :binding="content" class="gantt-chart" :aria-label="label" />
</template>
