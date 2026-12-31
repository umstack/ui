import type { HTMLAttributes } from 'svelte/elements'
import type { FilterBuilderOptions, FilterGroup } from '@umstack/core'

type Options = Omit<FilterBuilderOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface FilterBuilderProps
  extends Options, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof Options> {
  name?: string
  onValueChange?: (value: FilterGroup) => void
}

export { default as FilterBuilder } from './FilterBuilder.svelte'
export {
  addFilterGroup,
  addFilterRule,
  countFilterRules,
  createFilterGroup,
  createFilterPredicate,
  createFilterRule,
  evaluateFilterGroup,
  formatFilterSummary,
  parseFilterGroup,
  removeFilterNode,
  serializeFilterGroup,
  updateFilterCombinator,
  updateFilterRule,
  validateFilterGroup,
} from '@umstack/core'
export type {
  FilterBuilderLabels,
  FilterCombinator,
  FilterFieldDefinition,
  FilterFieldOption,
  FilterFieldType,
  FilterGroup,
  FilterNode,
  FilterOperator,
  FilterRule,
} from '@umstack/core'
