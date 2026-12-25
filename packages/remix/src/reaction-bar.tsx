import '@umstack/core/css/reaction-bar'
import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { ReactionBarController, cls, type ReactionBarOptions } from '@umstack/core'

export type { ReactionBarLabels, ReactionBarOptions, ReactionItem, ReactionOption } from '@umstack/core'

export interface ReactionBarProps extends ReactionBarOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLDivElement>
}

export function ReactionBar(handle: Handle<ReactionBarProps>) {
  let controller: ReactionBarController | undefined
  const bind = ref((node: HTMLDivElement, signal: AbortSignal) => {
    const current = controller = new ReactionBarController(node, () => handle.props)
    current.connect()
    signal.addEventListener('abort', () => {
      current.disconnect()
      controller = undefined
    }, { once: true })
  })

  return () => {
    const { id, labels, class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return (
      <div
        id={id}
        class={cls('reaction-bar', className)}
        role="group"
        aria-label={labels?.groupLabel ?? 'Reactions'}
        mix={[bind, mix]}
      />
    )
  }
}
