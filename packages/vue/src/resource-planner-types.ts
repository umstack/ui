import type { ResourcePlannerOptions } from '@umstack/core'

export interface ResourcePlannerProps
  extends Omit<ResourcePlannerOptions, 'onViewChange' | 'onDateChange' | 'onGroupChange' | 'onSelectAllocation' | 'onAllocationMove'> {}
