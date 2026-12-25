import '@umstack/core/css/container-visibility'
import { createEffect, createMemo, createSignal, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import {
  observeContainerVisibility,
  usesCustomContainerRange,
  type ContainerVisibilityOptions,
} from '@umstack/core'

export type { ContainerBreakpoint, ContainerVisibilityMode, ContainerVisibilityOptions } from '@umstack/core'

export interface ContainerVisibilityProps
  extends ContainerVisibilityOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof ContainerVisibilityOptions | 'children'> {
  children?: JSX.Element
}

export function ContainerVisibility(props: ContainerVisibilityProps) {
  const rest = omit(props, 'above', 'below', 'minWidth', 'maxWidth', 'mode', 'defaultVisible', 'onVisibilityChange', 'class', 'children')
  let root!: HTMLDivElement
  const [visible, setVisible] = createSignal(untrack(() => props.defaultVisible ?? true))
  const custom = createMemo(() => usesCustomContainerRange(props))
  let stop: (() => void) | undefined

  const bind = () => {
    stop?.()
    stop = undefined
    if (!root) return
    stop = observeContainerVisibility(root, () => props, next => setVisible(next))
  }

  onSettled(() => {
    untrack(bind)
    return () => { stop?.(); stop = undefined }
  })

  createEffect(
    () => [props.above, props.below, props.minWidth, props.maxWidth, props.mode],
    () => { untrack(bind) },
  )

  return (
    <div
      {...rest}
      ref={node => { root = node }}
      class={['container-visibility', props.class]}
      data-above={props.above}
      data-below={props.below}
      data-mode={props.mode === 'hide' ? 'hide' : undefined}
      data-custom-range={custom() ? '' : undefined}
      data-visible={visible() ? 'true' : 'false'}
    >
      <div class="container-visibility-content" hidden={custom() ? !visible() : undefined}>
        {props.children}
      </div>
    </div>
  )
}
