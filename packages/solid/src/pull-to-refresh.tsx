import { createEffect, merge, onSettled, untrack } from 'solid-js'
import type { ParentProps } from 'solid-js'
import { cls, PullToRefreshController } from '@umstack/core'
import type { PullToRefreshOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/pull-to-refresh'

export type { PullToRefreshOptions, PullToRefreshState } from '@umstack/core'

export interface PullToRefreshProps extends PullToRefreshOptions, ParentProps {
  class?: string
  ref?: (el: HTMLDivElement) => void
}

export function PullToRefresh(props: PullToRefreshProps) {
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  let root!: HTMLDivElement
  let controller: PullToRefreshController | undefined
  onSettled(() => {
    const current = controller = new PullToRefreshController(root, () => options)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.threshold, props.refreshing, props.disabled, props.showRefreshButton, props.pullLabel, props.releaseLabel, props.refreshingLabel, props.completeLabel, props.failedLabel, props.refreshButtonLabel, props.disableAnimation, options.i18n],
    () => { untrack(() => controller?.sync()) },
  )
  return (
    <div ref={node => { root = node; untrack(() => props.ref?.(node)) }} class={cls('pull-to-refresh', props.class)}>
      <div class="pull-to-refresh-content">{props.children}</div>
    </div>
  )
}
