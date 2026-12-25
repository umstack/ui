import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, ActivityFeedController } from '@umstack/core'
import type { ActivityFeedOptions } from '@umstack/core'
import { serverViewProps } from './server-view.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/activity-feed'

export type { ActivityEvent, ActivityFeedLabels, ActivityFeedOptions, ActivityGroup, ActivityGroupBy } from '@umstack/core'

export interface ActivityFeedProps extends ActivityFeedOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function ActivityFeed(handle: Handle<ActivityFeedProps>) {
  const contextI18n = useI18n(handle)
  const options = () => ({ ...handle.props, i18n: handle.props.i18n ?? contextI18n() })
  let controller: ActivityFeedController | undefined
  const server = serverViewProps(new ActivityFeedController(null, options))
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new ActivityFeedController(node, options)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })

  return () => {
    const { id, label, class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return <section {...server} id={id} class={cls('activity-feed', className)} aria-label={label} mix={[bind, mix]} />
  }
}
