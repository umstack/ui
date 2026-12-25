import type { HTMLAttributes } from 'svelte/elements'
import type { OrgChartOptions } from '@umstack/core'

export interface OrgChartProps extends OrgChartOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | keyof OrgChartOptions> {}

export { default as OrgChart } from './OrgChart.svelte'
export type { OrgChartLabels, OrgChartNode, OrgChartOptions, OrgChartOrientation, OrgChartSelectionMode } from '@umstack/core'
