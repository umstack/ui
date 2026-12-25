import '@umstack/core/css/sticky-section'
import { Show, createEffect, createMemo, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { StickySectionController, stickySectionScrolls, stickySectionStyle, type StickySectionOptions } from '@umstack/core'

export type { StickySectionOptions } from '@umstack/core'

function mergeStyle(
  custom: Record<string, string | undefined>,
  userStyle: JSX.HTMLAttributes<HTMLElement>['style'],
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

export interface StickySectionProps
  extends StickySectionOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof StickySectionOptions | 'children'> {
  header?: JSX.Element
  footer?: JSX.Element
  children?: JSX.Element
}

export function StickySection(props: StickySectionProps) {
  const rest = omit(props, 'label', 'maxHeight', 'scrollMargin', 'headerOffset', 'footerOffset', 'bordered', 'header', 'footer', 'class', 'style', 'children')
  let section!: HTMLElement
  const style = createMemo(() => mergeStyle(stickySectionStyle(props), props.style))

  let controller: StickySectionController | undefined

  onSettled(() => {
    const current = controller = new StickySectionController()
    untrack(() => current.connect(section))
    return () => {
      current.disconnect()
      controller = undefined
    }
  })

  // A new style string replaces the bar heights too.
  createEffect(style, () => { untrack(() => controller?.syncBarHeights()) })

  return (
    <section
      {...rest}
      ref={node => { section = node }}
      class={['sticky-section', props.class]}
      aria-label={props.label ?? props['aria-label']}
      data-scrollable={stickySectionScrolls(props) ? '' : undefined}
      data-bordered={props.bordered ? '' : undefined}
      style={style()}
    >
      <Show when={props.header !== undefined && props.header !== null}>
        <header class="sticky-section-header">{props.header}</header>
      </Show>
      <div class="sticky-section-body">{props.children}</div>
      <Show when={props.footer !== undefined && props.footer !== null}>
        <footer class="sticky-section-footer">{props.footer}</footer>
      </Show>
    </section>
  )
}
