import { createUniqueId, omit } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { ExpandableTextController, expandableTextView } from '@umstack/core'
import type { ExpandableTextOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/expandable-text'

export type { ExpandableTextLabels } from '@umstack/core'

export interface ExpandableTextProps extends ExpandableTextOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof ExpandableTextOptions | 'children' | 'ref'> {
  ref?: (element: HTMLDivElement) => void
}

export function ExpandableText(props: ExpandableTextProps) {
  const rest = omit(props, 'text', 'lines', 'maxChars', 'expanded', 'defaultExpanded', 'onExpandedChange', 'label', 'labels', 'i18n', 'class', 'ref')
  const id = createUniqueId()
  const view = useView(
    props,
    () => [props.text, props.lines, props.maxChars, props.expanded, props.label, props.labels],
    ExpandableTextController,
    options => expandableTextView(options, id),
  )

  return (
    <div
      {...rest}
      {...view.attributes}
      ref={view.ref}
      class={['expandable-text', props.class]}
    >
      {view.children()}
    </div>
  )
}
