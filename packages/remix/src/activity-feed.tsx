import type { Handle, MixValue } from '@remix-run/component'
import { cls, ActivityFeedController } from '@umstack/core'
import type { ActivityFeedOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/activity-feed'

export type { ActivityEvent, ActivityFeedLabels, ActivityFeedOptions, ActivityGroup, ActivityGroupBy } from '@umstack/core'

export interface ActivityFeedProps extends ActivityFeedOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function ActivityFeed(handle: Handle<ActivityFeedProps>) {
  const render = useView(handle, ActivityFeedController)

  return () => {
    const { id, label, class: className, mix } = handle.props
    const { attributes, content, bind } = render()
    return <section id={id} class={cls('activity-feed', className)} aria-label={label} {...attributes} mix={[bind, mix]}>{content}</section>
  }
}
