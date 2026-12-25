import '@umstack/core/css/visually-hidden'
import { createElement, type HTMLAttributes, type ReactNode, type Ref } from 'react'
import {
  cls,
  normalizeVisuallyHiddenElement,
  type VisuallyHiddenOptions,
} from '@umstack/core'

export type { VisuallyHiddenElement, VisuallyHiddenOptions } from '@umstack/core'

export interface VisuallyHiddenProps extends VisuallyHiddenOptions, HTMLAttributes<HTMLElement> {
  children?: ReactNode
  ref?: Ref<HTMLElement>
}

export function VisuallyHidden({
  focusable,
  as = 'span',
  className,
  children,
  ref,
  ...rest
}: VisuallyHiddenProps) {
  return createElement(
    normalizeVisuallyHiddenElement(as),
    {
      ref,
      ...rest,
      className: cls('visually-hidden', className),
      'data-focusable': focusable ? '' : undefined,
    },
    children,
  )
}
