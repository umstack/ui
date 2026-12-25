import '@umstack/core/css/snap-row'
import { useI18n } from './i18n.js'
import { on, ref } from '@remix-run/component'
import type { Handle, MixValue, RemixNode } from '@remix-run/component'
import {
  SnapRowController,
  cls,
  snapRowItemLabel,
  snapRowLabels,
  snapRowPositionText,
  snapRowStyle,
  type SnapRowOptions,
} from '@umstack/core'

export type { SnapRowAlign, SnapRowLabels, SnapRowOptions } from '@umstack/core'

export interface SnapRowProps extends SnapRowOptions {
  class?: string
  children?: RemixNode
  mix?: MixValue<HTMLElement>
}

export function SnapRow(handle: Handle<SnapRowProps>) {
  const i18n = useI18n(handle)
  let controller: SnapRowController | undefined
  let state = { index: handle.props.index ?? handle.props.defaultIndex ?? 0, total: 0 }

  const bindTrack = ref((node: HTMLDivElement, signal: AbortSignal) => {
    const current = controller = new SnapRowController({
      getOptions: () => handle.props,
      onUpdate: next => {
        state = next
        handle.update()
      },
    })
    current.connect(node)
    signal.addEventListener('abort', () => {
      current.disconnect()
      controller = undefined
    }, { once: true })
  })

  return () => {
    const props = handle.props
    const copy = snapRowLabels(props.labels, props.label, i18n())
    const activeIndex = props.index !== undefined ? props.index : state.index
    handle.queueTask(() => {
      controller?.syncControlled()
      controller?.syncCount()
    })

    return (
      <section class={cls('snap-row', props.class)} aria-label={copy.label} mix={props.mix}>
        <div
          class="snap-row-track"
          role="group"
          aria-label={copy.label}
          tabIndex={0}
          data-snap-align={props.snapAlign ?? 'start'}
          style={snapRowStyle(props)}
          mix={bindTrack}
        >
          {props.children}
        </div>
        <div class="snap-row-footer">
          {!props.hideControls ? (
            <div class="snap-row-controls">
              <button
                type="button"
                class="snap-row-button"
                aria-label={copy.previous}
                aria-disabled={activeIndex <= 0 || state.total <= 1 ? 'true' : 'false'}
                mix={on('click', () => controller?.step(-1))}
              >
                <span aria-hidden="true" class="um-mirror-rtl">{'\u2190'}</span>
              </button>
              <button
                type="button"
                class="snap-row-button"
                aria-label={copy.next}
                aria-disabled={activeIndex >= state.total - 1 || state.total <= 1 ? 'true' : 'false'}
                mix={on('click', () => controller?.step(1))}
              >
                <span aria-hidden="true" class="um-mirror-rtl">{'\u2192'}</span>
              </button>
            </div>
          ) : null}
          <div class="snap-row-indicators">
            {Array.from({ length: state.total }, (_, i) => (
              <button
                key={i}
                type="button"
                class="snap-row-dot"
                aria-label={snapRowItemLabel(i, state.total, copy.item)}
                aria-current={i === activeIndex ? 'true' : undefined}
                mix={on('click', () => controller?.goTo(i))}
              />
            ))}
          </div>
          <output class="snap-row-position" aria-live="polite">
            {snapRowPositionText(activeIndex, state.total, copy.position)}
          </output>
        </div>
      </section>
    )
  }
}
