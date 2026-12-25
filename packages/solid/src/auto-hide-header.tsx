import '@umstack/core/css/auto-hide-header'
import { createEffect, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { AutoHideHeaderController, type AutoHideHeaderOptions } from '@umstack/core'

export type { AutoHideHeaderOptions, AutoHideScrollTarget } from '@umstack/core'

export interface AutoHideHeaderProps
  extends AutoHideHeaderOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof AutoHideHeaderOptions | 'children'> {
  children?: JSX.Element
}

export function AutoHideHeader(props: AutoHideHeaderProps) {
  const rest = omit(props, 'threshold', 'delta', 'scrollTarget', 'disabled', 'bordered', 'blurred', 'onHiddenChange', 'class', 'children')
  let header!: HTMLElement
  let controller: AutoHideHeaderController | undefined

  onSettled(() => {
    const current = controller = new AutoHideHeaderController(() => props)
    untrack(() => current.connect(header))
    return () => {
      current.disconnect()
      controller = undefined
    }
  })

  createEffect(
    () => [props.threshold, props.delta, props.scrollTarget, props.disabled],
    () => { untrack(() => controller?.sync()) },
  )

  return (
    <header
      {...rest}
      ref={node => { header = node }}
      class={['auto-hide-header', props.class]}
      data-bordered={props.bordered ? '' : undefined}
      data-blurred={props.blurred ? '' : undefined}
    >
      {props.children}
    </header>
  )
}
