import { createEffect, createUniqueId, merge, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { ExpandableTextController, expandableTextView } from '@umstack/core'
import type { ExpandableTextOptions } from '@umstack/core'
import { firstContent } from './view-content.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/expandable-text'

export type { ExpandableTextLabels } from '@umstack/core'

export interface ExpandableTextProps extends ExpandableTextOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof ExpandableTextOptions | 'children' | 'ref'> {
  ref?: (element: HTMLDivElement) => void
}

export function ExpandableText(props: ExpandableTextProps) {
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  const rest = omit(props, 'text', 'lines', 'maxChars', 'expanded', 'defaultExpanded', 'onExpandedChange', 'label', 'labels', 'i18n', 'class', 'ref')
  let root!: HTMLDivElement
  let controller: ExpandableTextController | undefined
  const id = createUniqueId()
  const first = untrack(() => firstContent(() => expandableTextView(options, id)))
  onSettled(() => {
    const current = controller = new ExpandableTextController(root, () => options)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.text, props.lines, props.maxChars, props.expanded, props.label, props.labels, options.i18n],
    () => { untrack(() => controller?.sync()) },
  )

  return (
    <div
      {...rest}
      {...first.attributes}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      class={['expandable-text', props.class]}
    >
      {first.children()}
    </div>
  )
}
