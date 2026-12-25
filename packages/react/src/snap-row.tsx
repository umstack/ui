import '@umstack/core/css/snap-row'
import { useI18n } from './i18n.js'
import { useLayoutEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode, type Ref } from 'react'
import {
  SnapRowController,
  cls,
  snapRowItemLabel,
  snapRowLabels,
  snapRowPositionText,
  snapRowStyle,
  type SnapRowOptions,
} from '@umstack/core'
import { useMergedRef } from './merge-refs.js'

export type { SnapRowAlign, SnapRowLabels, SnapRowOptions } from '@umstack/core'

export interface SnapRowProps extends SnapRowOptions, HTMLAttributes<HTMLElement> {
  children?: ReactNode
  ref?: Ref<HTMLElement>
}

export function SnapRow({
  label,
  itemWidth,
  gap,
  snapAlign = 'start',
  index,
  defaultIndex = 0,
  hideControls,
  labels,
  onIndexChange,
  className,
  style,
  children,
  ref,
  ...rest
}: SnapRowProps) {
  const internalRef = useRef<HTMLElement | null>(null)
  const mergedRef = useMergedRef(internalRef, ref)
  const trackRef = useRef<HTMLDivElement | null>(null)

  const latest = useRef<SnapRowOptions>({
    label, itemWidth, gap, snapAlign, index, defaultIndex, hideControls, labels, onIndexChange,
  })
  latest.current = {
    label, itemWidth, gap, snapAlign, index, defaultIndex, hideControls, labels, onIndexChange,
  }

  const [state, setState] = useState({ index: index ?? defaultIndex, total: 0 })
  const controllerRef = useRef<SnapRowController | null>(null)

  useLayoutEffect(() => {
    const track = trackRef.current
    if (!track) return
    const controller = new SnapRowController({
      getOptions: () => latest.current,
      onUpdate: next => setState(next),
    })
    controllerRef.current = controller
    controller.connect(track)
    return () => {
      controller.disconnect()
      controllerRef.current = null
    }
  }, [])

  useLayoutEffect(() => {
    controllerRef.current?.syncControlled()
  }, [index])

  useLayoutEffect(() => {
    controllerRef.current?.syncCount()
  }, [children])

  const copy = snapRowLabels(labels, label, useI18n())
  const vars = snapRowStyle({ itemWidth, gap })
  const trackStyle: CSSProperties = {}
  if (vars['--snap-item-width']) (trackStyle as Record<string, string>)['--snap-item-width'] = vars['--snap-item-width']
  if (vars['--snap-gap']) (trackStyle as Record<string, string>)['--snap-gap'] = vars['--snap-gap']

  const activeIndex = index !== undefined ? index : state.index

  return (
    <section
      ref={mergedRef}
      {...rest}
      className={cls('snap-row', className)}
      aria-label={copy.label}
      style={style}
    >
      <div
        ref={trackRef}
        className="snap-row-track"
        role="group"
        aria-label={copy.label}
        tabIndex={0}
        data-snap-align={snapAlign}
        style={trackStyle}
      >
        {children}
      </div>
      <div className="snap-row-footer">
        {!hideControls && (
          <div className="snap-row-controls">
            <button
              type="button"
              className="snap-row-button"
              aria-label={copy.previous}
              aria-disabled={activeIndex <= 0 || state.total <= 1}
              onClick={() => controllerRef.current?.step(-1)}
            >
              <span aria-hidden="true" className="um-mirror-rtl">{'\u2190'}</span>
            </button>
            <button
              type="button"
              className="snap-row-button"
              aria-label={copy.next}
              aria-disabled={activeIndex >= state.total - 1 || state.total <= 1}
              onClick={() => controllerRef.current?.step(1)}
            >
              <span aria-hidden="true" className="um-mirror-rtl">{'\u2192'}</span>
            </button>
          </div>
        )}
        <div className="snap-row-indicators">
          {Array.from({ length: state.total }, (_, i) => (
            <button
              key={i}
              type="button"
              className="snap-row-dot"
              aria-label={snapRowItemLabel(i, state.total, copy.item)}
              aria-current={i === activeIndex ? 'true' : undefined}
              onClick={() => controllerRef.current?.goTo(i)}
            />
          ))}
        </div>
        <output className="snap-row-position" aria-live="polite">
          {snapRowPositionText(activeIndex, state.total, copy.position)}
        </output>
      </div>
    </section>
  )
}
