import type { HTMLAttributes } from 'svelte/elements'
import type { BarChartOptions, DonutChartOptions, LineChartOptions } from '@umstack/core'

type FigureProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'>
export interface LineChartProps extends LineChartOptions, FigureProps {}
export interface BarChartProps extends BarChartOptions, FigureProps {}
export interface DonutChartProps extends DonutChartOptions, FigureProps {}

export { default as LineChart } from './LineChart.svelte'
export { default as BarChart } from './BarChart.svelte'
export { default as DonutChart } from './DonutChart.svelte'
export type {
  BarChartOptions,
  ChartColor,
  ChartLabels,
  ChartSeries,
  ChartSummary,
  ChartValue,
  DonutChartItem,
  DonutChartOptions,
  LineChartOptions,
} from '@umstack/core'
