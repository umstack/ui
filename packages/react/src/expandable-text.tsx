import { useId, type HTMLAttributes, type Ref } from 'react'
import { cls, ExpandableTextController, expandableTextView } from '@umstack/core'
import type { ExpandableTextOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/expandable-text'

export type { ExpandableTextLabels } from '@umstack/core'

export interface ExpandableTextProps extends ExpandableTextOptions, Omit<HTMLAttributes<HTMLDivElement>, keyof ExpandableTextOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLDivElement>
}

export function ExpandableText(props: ExpandableTextProps) {
  const {
    text, lines, maxChars, expanded, defaultExpanded, onExpandedChange, label, labels, i18n,
    className, ref, ...rest
  } = props
  const id = useId()
  const view = useView(props, ref, ExpandableTextController, options => expandableTextView(options, id))

  return <div {...rest} {...view} className={cls('expandable-text', className)} />
}
