import type { GanttChartOptions } from '@umstack/core'

export interface GanttChartProps
  extends Omit<GanttChartOptions, 'onScaleChange' | 'onSelectTask' | 'onTaskChange'> {}
