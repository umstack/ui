import '@umstack/core/css/container-visibility'
import { ref } from '@remix-run/component'
import type { Handle, MixValue, RemixNode } from '@remix-run/component'
import {
  cls,
  observeContainerVisibility,
  usesCustomContainerRange,
  type ContainerVisibilityOptions,
} from '@umstack/core'

export type { ContainerBreakpoint, ContainerVisibilityMode, ContainerVisibilityOptions } from '@umstack/core'

export interface ContainerVisibilityProps extends ContainerVisibilityOptions {
  class?: string
  children?: RemixNode
  mix?: MixValue<HTMLDivElement>
}

export function ContainerVisibility(handle: Handle<ContainerVisibilityProps>) {
  let visible = handle.props.defaultVisible ?? true

  const bind = ref((node: HTMLDivElement, signal: AbortSignal) => {
    const stop = observeContainerVisibility(
      node,
      () => handle.props,
      next => {
        visible = next
        handle.update()
      },
    )
    signal.addEventListener('abort', stop, { once: true })
  })

  return () => {
    const props = handle.props
    const custom = usesCustomContainerRange(props)
    return (
      <div
        class={cls('container-visibility', props.class)}
        data-above={props.above}
        data-below={props.below}
        data-mode={props.mode === 'hide' ? 'hide' : undefined}
        data-custom-range={custom ? '' : undefined}
        data-visible={visible ? 'true' : 'false'}
        mix={[bind, props.mix]}
      >
        <div class="container-visibility-content" hidden={custom ? !visible : undefined}>
          {props.children}
        </div>
      </div>
    )
  }
}
