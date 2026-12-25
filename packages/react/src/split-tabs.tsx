import '@umstack/core/css/split-tabs'
import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode, type Ref } from 'react'
import {
  cls,
  observeSplitTabsMode,
  splitTabsFocusedSide,
  splitTabsNextSide,
  splitTabsPreset,
  splitTabsStyle,
  type SplitSide,
  type SplitTabsMode,
  type SplitTabsOptions,
} from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'

export type { ContainerBreakpoint, SplitSide, SplitTabsMode, SplitTabsOptions } from '@umstack/core'

function mergeCustomProperties(
  vars: Record<string, string | undefined>,
  style?: CSSProperties,
): CSSProperties | undefined {
  let custom: Record<string, string> | undefined
  for (const [key, value] of Object.entries(vars)) {
    if (value !== undefined) {
      custom ??= {}
      custom[key] = value
    }
  }
  if (!custom) return style
  return { ...custom, ...style } as CSSProperties
}

export interface SplitTabsProps extends SplitTabsOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  start: ReactNode
  end: ReactNode
  ref?: Ref<HTMLDivElement>
}

export function SplitTabs({
  startLabel,
  endLabel,
  label,
  breakpoint,
  ratio,
  gap,
  activeSide,
  defaultActiveSide = 'start',
  onActiveSideChange,
  onModeChange,
  start,
  end,
  className,
  style,
  ref,
  ...rest
}: SplitTabsProps) {
  const uid = useId()
  const i18n = useI18n()
  const internalRef = useRef<HTMLDivElement | null>(null)
  const mergedRef = useMergedRef(internalRef, ref)
  const startTabRef = useRef<HTMLButtonElement | null>(null)
  const endTabRef = useRef<HTMLButtonElement | null>(null)

  const [uncontrolledSide, setUncontrolledSide] = useState<SplitSide>(defaultActiveSide)
  const [mode, setMode] = useState<SplitTabsMode | undefined>(undefined)

  const currentSide = activeSide ?? uncontrolledSide
  const breakpointRef = useRef(breakpoint)
  breakpointRef.current = breakpoint
  const onModeChangeRef = useRef(onModeChange)
  onModeChangeRef.current = onModeChange

  const selectSide = (next: SplitSide, focusTab = false) => {
    if (activeSide === undefined) setUncontrolledSide(next)
    if (focusTab) (next === 'start' ? startTabRef : endTabRef).current?.focus()
    if (next !== currentSide) onActiveSideChange?.(next)
  }
  const selectSideRef = useRef(selectSide)
  selectSideRef.current = selectSide

  useLayoutEffect(() => {
    const el = internalRef.current
    if (!el) return
    return observeSplitTabsMode(
      el,
      () => breakpointRef.current,
      nextMode => {
        const focused = nextMode === 'tabs' ? splitTabsFocusedSide(el) : undefined
        if (focused) selectSideRef.current(focused)
        setMode(nextMode)
        onModeChangeRef.current?.(nextMode)
      },
    )
  }, [breakpoint])

  const startSelected = currentSide === 'start'
  const isTabs = mode === 'tabs'
  const vars = splitTabsStyle({ ratio, gap })

  return (
    <div
      ref={mergedRef}
      {...rest}
      className={cls('split-tabs', className)}
      data-breakpoint={splitTabsPreset(breakpoint)}
      data-mode={mode}
      style={mergeCustomProperties(vars, style)}
    >
      <div
        className="split-tabs-tablist"
        role="tablist"
        aria-label={label ?? i18n.t('splitTabs.label', 'Panels')}
        onKeyDown={event => {
          const next = splitTabsNextSide(currentSide, event, event.currentTarget)
          if (!next) return
          event.preventDefault()
          selectSide(next, true)
        }}
      >
        <button
          ref={startTabRef}
          id={`${uid}-tab-start`}
          type="button"
          role="tab"
          className="split-tabs-tab"
          aria-selected={startSelected}
          aria-controls={`${uid}-panel-start`}
          tabIndex={startSelected ? 0 : -1}
          onClick={() => selectSide('start')}
        >
          {startLabel}
        </button>
        <button
          ref={endTabRef}
          id={`${uid}-tab-end`}
          type="button"
          role="tab"
          className="split-tabs-tab"
          aria-selected={!startSelected}
          aria-controls={`${uid}-panel-end`}
          tabIndex={startSelected ? -1 : 0}
          onClick={() => selectSide('end')}
        >
          {endLabel}
        </button>
      </div>
      <div className="split-tabs-panels">
        <section
          id={`${uid}-panel-start`}
          className="split-tabs-panel"
          data-side="start"
          data-inactive={startSelected ? undefined : 'true'}
          role={isTabs ? 'tabpanel' : 'region'}
          aria-labelledby={isTabs ? `${uid}-tab-start` : undefined}
          aria-label={isTabs ? undefined : startLabel}
          hidden={isTabs && !startSelected}
        >
          {start}
        </section>
        <section
          id={`${uid}-panel-end`}
          className="split-tabs-panel"
          data-side="end"
          data-inactive={startSelected ? 'true' : undefined}
          role={isTabs ? 'tabpanel' : 'region'}
          aria-labelledby={isTabs ? `${uid}-tab-end` : undefined}
          aria-label={isTabs ? undefined : endLabel}
          hidden={isTabs && startSelected}
        >
          {end}
        </section>
      </div>
    </div>
  )
}
