import type { HTMLAttributes } from 'svelte/elements'
import type { ResourcePlannerOptions } from '@umstack/core'

export interface ResourcePlannerProps
  extends ResourcePlannerOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | keyof ResourcePlannerOptions> {}

export { default as ResourcePlanner } from './ResourcePlanner.svelte'
export { moveResourceAllocation } from '@umstack/core'
export type { PlannerResource, ResourceAllocation, ResourceAllocationMoveEvent, ResourcePlannerLabels, ResourcePlannerView } from '@umstack/core'
