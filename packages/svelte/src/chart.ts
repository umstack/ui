import type { HTMLAttributes } from 'svelte/elements'
import type {
  AreaChartOptions,
  BarChartOptions,
  CalendarHeatmapOptions,
  ComboChartOptions,
  DonutChartOptions,
  HeatmapOptions,
  LineChartOptions,
  SmallMultiplesOptions,
  SparklineOptions,
} from '@umstack/core'

type FigureProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'color' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'>
export interface LineChartProps extends LineChartOptions, FigureProps {}
export interface BarChartProps extends BarChartOptions, FigureProps {}
export interface AreaChartProps extends AreaChartOptions, FigureProps {}
export interface ComboChartProps extends ComboChartOptions, FigureProps {}
export interface SmallMultiplesProps extends SmallMultiplesOptions, FigureProps {}
export interface DonutChartProps extends DonutChartOptions, FigureProps {}
export interface HeatmapProps extends HeatmapOptions, FigureProps {}
export interface CalendarHeatmapProps extends CalendarHeatmapOptions, FigureProps {}
export interface SparklineProps extends SparklineOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color'> {}

export { default as LineChart } from './LineChart.svelte'
export { default as BarChart } from './BarChart.svelte'
export { default as AreaChart } from './AreaChart.svelte'
export { default as ComboChart } from './ComboChart.svelte'
export { default as SmallMultiples } from './SmallMultiples.svelte'
export { default as DonutChart } from './DonutChart.svelte'
export { default as Heatmap } from './Heatmap.svelte'
export { default as CalendarHeatmap } from './CalendarHeatmap.svelte'
export { default as Sparkline } from './Sparkline.svelte'
export type {
  AreaChartOptions,
  BarChartLayout,
  BarChartOptions,
  CalendarHeatmapItem,
  CalendarHeatmapOptions,
  ChartAxis,
  ChartColor,
  ChartComparison,
  ChartLabels,
  ChartMarkedRange,
  ChartSeries,
  ChartSummary,
  ChartTargetLine,
  ChartValue,
  ComboChartOptions,
  ComboChartSeries,
  DonutChartItem,
  DonutChartOptions,
  HeatmapOptions,
  LineChartOptions,
  SmallMultiplesOptions,
  SmallMultiplesPanel,
  SparklineOptions,
} from '@umstack/core'
