import '@umstack/core/css/reaction-bar'
import { createEffect, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { ReactionBarController, type ReactionBarOptions } from '@umstack/core'

export type { ReactionBarLabels, ReactionBarOptions, ReactionItem, ReactionOption } from '@umstack/core'

export interface ReactionBarProps
  extends ReactionBarOptions,
    Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof ReactionBarOptions | 'children' | 'ref'> {
  ref?: (element: HTMLDivElement) => void
}

export function ReactionBar(props: ReactionBarProps) {
  const rest = omit(
    props,
    'reactions', 'defaultReactions', 'availableReactions', 'allowAdd', 'disabled', 'size',
    'locale', 'labels', 'onToggle', 'onAdd', 'onReactionsChange', 'class', 'ref',
  )
  let root!: HTMLDivElement
  let controller: ReactionBarController | undefined

  onSettled(() => {
    const current = controller = new ReactionBarController(root, () => props)
    untrack(() => current.connect())
    return () => current.disconnect()
  })

  createEffect(
    () => [props.reactions, props.defaultReactions, props.availableReactions, props.allowAdd, props.disabled, props.size, props.locale, props.labels],
    () => { untrack(() => controller?.sync()) },
  )

  return (
    <div
      {...rest}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      role="group"
      aria-label={props.labels?.groupLabel ?? 'Reactions'}
      class={['reaction-bar', props.class]}
    />
  )
}
