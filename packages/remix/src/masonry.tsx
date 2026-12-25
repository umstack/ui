import '@umstack/core/css/masonry'
import { ref } from '@remix-run/component'
import type { Handle, MixValue, RemixNode } from '@remix-run/component'
import { MasonryController, cls, masonryStyle, type MasonryOptions } from '@umstack/core'

export type { MasonryOptions } from '@umstack/core'

export interface MasonryProps extends MasonryOptions {
  class?: string
  children?: RemixNode
  mix?: MixValue<HTMLDivElement>
}

export function Masonry(handle: Handle<MasonryProps>) {
  let controller: MasonryController | undefined
  const bind = ref((node: HTMLDivElement, signal: AbortSignal) => {
    const current = controller = new MasonryController(() => handle.props.rowUnit ?? 1)
    current.connect(node)
    signal.addEventListener('abort', () => {
      current.disconnect()
      controller = undefined
    }, { once: true })
  })

  return () => {
    const props = handle.props
    const style = masonryStyle(props)
    handle.queueTask(() => controller?.layout())
    return (
      <div
        class={cls('masonry', props.class)}
        data-auto-fit={style['--masonry-min'] !== undefined ? '' : undefined}
        style={style}
        mix={[bind, props.mix]}
      >
        {props.children}
      </div>
    )
  }
}
