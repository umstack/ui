import '@umstack/core/css/scroll-shadow'
import { cls, scrollShadowState } from '@umstack/core'
import type { Orientation, Size } from '@umstack/core'
import { omit, createSignal, onSettled, type ParentProps } from 'solid-js'

export interface ScrollShadowProps extends ParentProps {
  size?: Size
  orientation?: Orientation
  hideScrollBar?: boolean
  class?: string
}

export function ScrollShadow(props: ScrollShadowProps) {
  const others = omit(props,
    'size', 'orientation', 'hideScrollBar', 'class', 'children'
  )

  const [scroll, setScroll] = createSignal<string | undefined>(undefined)
  let containerRef: HTMLDivElement | undefined

  function updateScroll() {
    const el = containerRef
    if (!el) return
    setScroll(scrollShadowState(el, props.orientation))
  }

  onSettled(() => updateScroll())

  return (
    <div
      ref={containerRef}
      class={cls('scroll-shadow', props.class)}
      data-size={props.size}
      data-orientation={props.orientation ?? 'vertical'}
      data-scroll={scroll()}
      data-hide-scrollbar={props.hideScrollBar ? '' : undefined}
      onScroll={updateScroll}
      {...others}
    >
      {props.children}
    </div>
  )
}
