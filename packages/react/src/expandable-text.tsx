import { useId, type HTMLAttributes, type Ref } from 'react'
import { cls, ExpandableTextController, expandableTextView } from '@umstack/core'
import type { ExpandableTextOptions } from '@umstack/core'
import { useView } from './use-view.js'
import { useI18n } from './i18n.js'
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
  const contextI18n = useI18n()
  const options = { ...props, i18n: props.i18n ?? contextI18n }
  const id = useId()
  const view = useView(options, ref, options => expandableTextView(options, id), ExpandableTextController)

  return <div {...rest} {...view} className={cls('expandable-text', className)} />
}
