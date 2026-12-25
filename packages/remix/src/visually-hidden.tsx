import '@umstack/core/css/visually-hidden'
import type { Handle, MixValue, RemixNode } from '@remix-run/component'
import {
  cls,
  normalizeVisuallyHiddenElement,
  type VisuallyHiddenOptions,
} from '@umstack/core'

export type { VisuallyHiddenElement, VisuallyHiddenOptions } from '@umstack/core'

export interface VisuallyHiddenProps extends VisuallyHiddenOptions {
  class?: string
  children?: RemixNode
  mix?: MixValue<HTMLElement>
}

export function VisuallyHidden(handle: Handle<VisuallyHiddenProps>) {
  return () => {
    const props = handle.props
    const tag = normalizeVisuallyHiddenElement(props.as)
    const shared = {
      class: cls('visually-hidden', props.class),
      'data-focusable': props.focusable ? '' : undefined,
      mix: props.mix,
    }
    return tag === 'div' ? <div {...shared}>{props.children}</div> : <span {...shared}>{props.children}</span>
  }
}
