import '@umstack/core/css/dropdown'
import '@umstack/core/css/resource-planner'
import { ref, unsafeHTML } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, ResourcePlannerController } from '@umstack/core'
import type { ResourcePlannerOptions } from '@umstack/core'
import { useI18n } from './i18n.js'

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
  const contextI18n = useI18n(handle)
  const options = () => ({ ...handle.props, i18n: handle.props.i18n ?? contextI18n() })
  // Only the server writes the content. In the browser the controller takes over the same
  // elements, but a second `innerHTML` would replace them.
  const html = typeof document === 'undefined' ? unsafeHTML(ResourcePlannerController.html(options())) : undefined
  let controller: ResourcePlannerController | undefined
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new ResourcePlannerController(node, options)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })

  return () => {
    const { id, label, 'aria-label': ariaLabel, class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return <section id={id} class={cls('resource-planner', className)} aria-label={ariaLabel ?? label} mix={[bind, mix]} innerHTML={html} />
  }
}
