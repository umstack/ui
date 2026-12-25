import '@umstack/core/css/visually-hidden'
import { createMemo, omit } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { normalizeVisuallyHiddenElement, type VisuallyHiddenOptions } from '@umstack/core'

export type { VisuallyHiddenElement, VisuallyHiddenOptions } from '@umstack/core'

export interface VisuallyHiddenProps
  extends VisuallyHiddenOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof VisuallyHiddenOptions | 'children' | 'ref'> {
  children?: JSX.Element
}

export function VisuallyHidden(props: VisuallyHiddenProps) {
  const rest = omit(props, 'focusable', 'as', 'class', 'children')
  const tag = createMemo(() => normalizeVisuallyHiddenElement(props.as))

  return (
    <>
      {tag() === 'div' ? (
        <div {...rest} class={['visually-hidden', props.class]} data-focusable={props.focusable ? '' : undefined}>
          {props.children}
        </div>
      ) : (
        <span {...rest} class={['visually-hidden', props.class]} data-focusable={props.focusable ? '' : undefined}>
          {props.children}
        </span>
      )}
    </>
  )
}
