import '@umstack/core/css/split-tabs'
import { createEffect, createMemo, createSignal, createUniqueId, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import {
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

export type { ContainerBreakpoint, SplitSide, SplitTabsMode, SplitTabsOptions } from '@umstack/core'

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

export interface SplitTabsProps
  extends SplitTabsOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof SplitTabsOptions | 'children'> {
  start: JSX.Element
  end: JSX.Element
}

export function SplitTabs(props: SplitTabsProps) {
  const rest = omit(
    props,
    'startLabel',
    'endLabel',
    'label',
    'breakpoint',
    'ratio',
    'gap',
    'activeSide',
    'defaultActiveSide',
    'onActiveSideChange',
    'onModeChange',
    'start',
    'end',
    'class',
    'style',
  )
  const uid = createUniqueId()
  let root!: HTMLDivElement
  let startTab!: HTMLButtonElement
  let endTab!: HTMLButtonElement

  const i18n = useI18n()
  const [uncontrolledSide, setUncontrolledSide] = createSignal<SplitSide>(untrack(() => props.defaultActiveSide ?? 'start'))
  const [mode, setMode] = createSignal<SplitTabsMode | undefined>(undefined)

  const currentSide = createMemo(() => props.activeSide ?? uncontrolledSide())
  const startSelected = createMemo(() => currentSide() === 'start')
  const isTabs = createMemo(() => mode() === 'tabs')
  const style = createMemo(() => mergeStyle(splitTabsStyle(props), props.style))
  let stop: (() => void) | undefined

  const bind = () => {
    stop?.()
    stop = undefined
    if (!root) return
    stop = observeSplitTabsMode(
      root,
      () => props.breakpoint,
      nextMode => {
        const focused = nextMode === 'tabs' ? splitTabsFocusedSide(root) : undefined
        if (focused) selectSide(focused)
        setMode(nextMode)
        props.onModeChange?.(nextMode)
      },
    )
  }

  onSettled(() => {
    untrack(bind)
    return () => { stop?.(); stop = undefined }
  })

  createEffect(() => props.breakpoint, () => { untrack(bind) })

  const selectSide = (next: SplitSide, focusTab = false) => {
    const prev = currentSide()
    if (props.activeSide === undefined) setUncontrolledSide(next)
    if (focusTab) (next === 'start' ? startTab : endTab)?.focus()
    if (next !== prev) props.onActiveSideChange?.(next)
  }

  return (
    <div
      {...rest}
      ref={node => { root = node }}
      class={['split-tabs', props.class]}
      data-breakpoint={splitTabsPreset(props.breakpoint)}
      data-mode={mode()}
      style={style()}
    >
      <div
        class="split-tabs-tablist"
        role="tablist"
        aria-label={props.label ?? i18n().t('splitTabs.label', 'Panels')}
        onKeyDown={event => {
          const next = splitTabsNextSide(currentSide(), event, event.currentTarget)
          if (!next) return
          event.preventDefault()
          selectSide(next, true)
        }}
      >
        <button
          ref={node => { startTab = node }}
          id={`${uid}-tab-start`}
          type="button"
          role="tab"
          class="split-tabs-tab"
          aria-selected={startSelected() ? 'true' : 'false'}
          aria-controls={`${uid}-panel-start`}
          tabindex={startSelected() ? 0 : -1}
          onClick={() => selectSide('start')}
        >
          {props.startLabel}
        </button>
        <button
          ref={node => { endTab = node }}
          id={`${uid}-tab-end`}
          type="button"
          role="tab"
          class="split-tabs-tab"
          aria-selected={!startSelected() ? 'true' : 'false'}
          aria-controls={`${uid}-panel-end`}
          tabindex={startSelected() ? -1 : 0}
          onClick={() => selectSide('end')}
        >
          {props.endLabel}
        </button>
      </div>
      <div class="split-tabs-panels">
        <section
          id={`${uid}-panel-start`}
          class="split-tabs-panel"
          data-side="start"
          data-inactive={startSelected() ? undefined : 'true'}
          role={isTabs() ? 'tabpanel' : 'region'}
          aria-labelledby={isTabs() ? `${uid}-tab-start` : undefined}
          aria-label={isTabs() ? undefined : props.startLabel}
          hidden={isTabs() && !startSelected()}
        >
          {props.start}
        </section>
        <section
          id={`${uid}-panel-end`}
          class="split-tabs-panel"
          data-side="end"
          data-inactive={startSelected() ? 'true' : undefined}
          role={isTabs() ? 'tabpanel' : 'region'}
          aria-labelledby={isTabs() ? `${uid}-tab-end` : undefined}
          aria-label={isTabs() ? undefined : props.endLabel}
          hidden={isTabs() && startSelected()}
        >
          {props.end}
        </section>
      </div>
    </div>
  )
}
