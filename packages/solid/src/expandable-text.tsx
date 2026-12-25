import { createEffect, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { ExpandableTextController } from '@umstack/core'
import type { ExpandableTextOptions } from '@umstack/core'
import '@umstack/core/css/expandable-text'

export type { ExpandableTextLabels } from '@umstack/core'

export interface ExpandableTextProps extends ExpandableTextOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof ExpandableTextOptions | 'children' | 'ref'> {
  ref?: (element: HTMLDivElement) => void
}

export function ExpandableText(props: ExpandableTextProps) {
  const rest = omit(props, 'text', 'lines', 'maxChars', 'expanded', 'defaultExpanded', 'onExpandedChange', 'label', 'labels', 'class', 'ref')
  let root!: HTMLDivElement
  let controller: ExpandableTextController | undefined
  onSettled(() => {
    const current = controller = new ExpandableTextController(root, () => props)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.text, props.lines, props.maxChars, props.expanded, props.label, props.labels],
    () => { untrack(() => controller?.sync()) },
  )

  return (
    <div
      {...rest}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      class={['expandable-text', props.class]}
    />
  )
}
