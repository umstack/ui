import '@umstack/core/css/dropdown'
import '@umstack/core/css/resource-planner'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, ResourcePlannerController } from '@umstack/core'
import type { ResourcePlannerOptions } from '@umstack/core'
import { useView } from './use-view.js'

export { moveResourceAllocation } from '@umstack/core'
export type {
  PlannerResource,
  ResourceAllocation,
  ResourceAllocationMoveEvent,
  ResourcePlannerLabels,
  ResourcePlannerOptions,
  ResourcePlannerView,
} from '@umstack/core'

export interface ResourcePlannerProps extends ResourcePlannerOptions {
  id?: string
  'aria-label'?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function ResourcePlanner(handle: Handle<ResourcePlannerProps>) {
  const render = useView(handle, ResourcePlannerController)

  return () => {
    const { id, label, 'aria-label': ariaLabel, class: className, mix } = handle.props
    const { attributes, content, bind } = render()
    return <section id={id} class={cls('resource-planner', className)} aria-label={ariaLabel ?? label} {...attributes} mix={[bind, mix]}>{content}</section>
  }
}
