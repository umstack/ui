import '@umstack/core/css/masonry'
import { createMemo, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { MasonryController, masonryStyle, type MasonryOptions } from '@umstack/core'

export type { MasonryOptions } from '@umstack/core'

function mergeStyle(
  custom: Record<string, string | undefined>,
  userStyle: JSX.HTMLAttributes<HTMLDivElement>['style'],
): JSX.CSSProperties | string {
  if (typeof userStyle === 'string') {
    const vars = Object.entries(custom)
      .filter(([, value]) => value !== undefined)
      .map(([key, value]) => `${key}:${value}`)
      .join(';')
    return vars ? `${vars};${userStyle}` : userStyle
  }
  return userStyle && typeof userStyle === 'object' ? { ...custom, ...userStyle } : custom
}

export interface MasonryProps
  extends MasonryOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof MasonryOptions | 'children'> {
  children?: JSX.Element
}

export function Masonry(props: MasonryProps) {
  const rest = omit(props, 'columns', 'minItemWidth', 'gap', 'rowUnit', 'class', 'style', 'children')
  let root!: HTMLDivElement
  const vars = createMemo(() => masonryStyle(props))
  const style = createMemo(() => mergeStyle(vars(), props.style))

  onSettled(() => {
    const controller = new MasonryController(() => props.rowUnit ?? 1)
    untrack(() => controller.connect(root))
    return () => controller.disconnect()
  })

  return (
    <div
      {...rest}
      ref={node => { root = node }}
      class={['masonry', props.class]}
      data-auto-fit={vars()['--masonry-min'] !== undefined ? '' : undefined}
      style={style()}
    >
      {props.children}
    </div>
  )
}
