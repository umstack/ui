import type { HTMLAttributes } from 'svelte/elements'
import type {
  BarChartOptions,
  CalendarHeatmapOptions,
  DonutChartOptions,
  HeatmapOptions,
  LineChartOptions,
  SparklineOptions,
} from '@umstack/core'

type FigureProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'color' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'>
export interface LineChartProps extends LineChartOptions, FigureProps {}
export interface BarChartProps extends BarChartOptions, FigureProps {}
export interface DonutChartProps extends DonutChartOptions, FigureProps {}
export interface HeatmapProps extends HeatmapOptions, FigureProps {}
export interface CalendarHeatmapProps extends CalendarHeatmapOptions, FigureProps {}
export interface SparklineProps extends SparklineOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color'> {}

export { default as LineChart } from './LineChart.svelte'
export { default as BarChart } from './BarChart.svelte'
export { default as DonutChart } from './DonutChart.svelte'
export { default as Heatmap } from './Heatmap.svelte'
export { default as CalendarHeatmap } from './CalendarHeatmap.svelte'
export { default as Sparkline } from './Sparkline.svelte'
export type {
  BarChartOptions,
  CalendarHeatmapItem,
  CalendarHeatmapOptions,
  ChartColor,
  ChartLabels,
  ChartSeries,
  ChartSummary,
  ChartValue,
  DonutChartItem,
  DonutChartOptions,
  HeatmapOptions,
  LineChartOptions,
  SparklineOptions,
} from '@umstack/core'
