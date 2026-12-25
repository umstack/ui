import '@umstack/core/css/sticky-section'
import { ref } from '@remix-run/component'
import type { Handle, MixValue, RemixNode } from '@remix-run/component'
import {
  StickySectionController,
  cls,
  stickySectionScrolls,
  stickySectionStyle,
  type StickySectionOptions,
} from '@umstack/core'

export type { StickySectionOptions } from '@umstack/core'

export interface StickySectionProps extends StickySectionOptions {
  header?: RemixNode
  footer?: RemixNode
  class?: string
  children?: RemixNode
  mix?: MixValue<HTMLElement>
}

export function StickySection(handle: Handle<StickySectionProps>) {
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const controller = new StickySectionController()
    controller.connect(node)
    signal.addEventListener('abort', () => controller.disconnect(), { once: true })
  })

  return () => {
    const props = handle.props
    return (
      <section
        class={cls('sticky-section', props.class)}
        aria-label={props.label}
        data-scrollable={stickySectionScrolls(props) ? '' : undefined}
        data-bordered={props.bordered ? '' : undefined}
        style={stickySectionStyle(props)}
        mix={[bind, props.mix]}
      >
        {props.header !== undefined && props.header !== null ? (
          <header class="sticky-section-header">{props.header}</header>
        ) : null}
        <div class="sticky-section-body">{props.children}</div>
        {props.footer !== undefined && props.footer !== null ? (
          <footer class="sticky-section-footer">{props.footer}</footer>
        ) : null}
      </section>
    )
  }
}
