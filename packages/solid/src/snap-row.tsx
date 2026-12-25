import '@umstack/core/css/snap-row'
import { useI18n } from './i18n.js'
import { For, Show, createEffect, createMemo, createSignal, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import {
  SnapRowController,
  snapRowItemLabel,
  snapRowLabels,
  snapRowPositionText,
  snapRowStyle,
  type SnapRowOptions,
} from '@umstack/core'

export type { SnapRowAlign, SnapRowLabels, SnapRowOptions } from '@umstack/core'

export interface SnapRowProps
  extends SnapRowOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof SnapRowOptions | 'children'> {
  children?: JSX.Element
}

export function SnapRow(props: SnapRowProps) {
  const rest = omit(props, 'label', 'itemWidth', 'gap', 'snapAlign', 'index', 'defaultIndex', 'hideControls', 'labels', 'onIndexChange', 'class', 'children')
  let track!: HTMLDivElement
  let controller: SnapRowController | undefined

  const [state, setState] = createSignal({
    index: untrack(() => props.index ?? props.defaultIndex ?? 0),
    total: 0,
  })

  const i18n = useI18n()
  const copy = createMemo(() => snapRowLabels(props.labels, props.label, i18n()))
  const trackStyle = createMemo(() => snapRowStyle(props))
  const activeIndex = createMemo(() => (props.index !== undefined ? props.index : state().index))
  const indices = createMemo(() => Array.from({ length: state().total }, (_, i) => i))

  onSettled(() => {
    const current = controller = new SnapRowController({
      getOptions: () => props,
      onUpdate: next => setState(next),
    })
    untrack(() => current.connect(track))
    return () => {
      current.disconnect()
      controller = undefined
    }
  })

  createEffect(() => props.index, () => { untrack(() => controller?.syncControlled()) })

  return (
    <section
      {...rest}
      class={['snap-row', props.class]}
      aria-label={copy().label}
    >
      <div
        ref={node => { track = node }}
        class="snap-row-track"
        role="group"
        aria-label={copy().label}
        tabindex={0}
        data-snap-align={props.snapAlign ?? 'start'}
        style={trackStyle()}
      >
        {props.children}
      </div>
      <div class="snap-row-footer">
        <Show when={!props.hideControls}>
          <div class="snap-row-controls">
            <button
              type="button"
              class="snap-row-button"
              aria-label={copy().previous}
              aria-disabled={activeIndex() <= 0 || state().total <= 1 ? 'true' : 'false'}
              onClick={() => controller?.step(-1)}
            >
              <span aria-hidden="true" class="um-mirror-rtl">{'\u2190'}</span>
            </button>
            <button
              type="button"
              class="snap-row-button"
              aria-label={copy().next}
              aria-disabled={activeIndex() >= state().total - 1 || state().total <= 1 ? 'true' : 'false'}
              onClick={() => controller?.step(1)}
            >
              <span aria-hidden="true" class="um-mirror-rtl">{'\u2192'}</span>
            </button>
          </div>
        </Show>
        <div class="snap-row-indicators">
          <For each={indices()}>
            {i => (
              <button
                type="button"
                class="snap-row-dot"
                aria-label={snapRowItemLabel(i, state().total, copy().item)}
                aria-current={i === activeIndex() ? 'true' : undefined}
                onClick={() => controller?.goTo(i)}
              />
            )}
          </For>
        </div>
        <output class="snap-row-position" aria-live="polite">
          {snapRowPositionText(activeIndex(), state().total, copy().position)}
        </output>
      </div>
    </section>
  )
}
