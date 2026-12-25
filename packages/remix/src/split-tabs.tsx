import '@umstack/core/css/split-tabs'
import { on, ref } from '@remix-run/component'
import type { Handle, MixValue, RemixNode } from '@remix-run/component'
import {
  cls,
  isPresetSplitBreakpoint,
  observeSplitTabsMode,
  splitTabsNextSide,
  splitTabsStyle,
  type SplitSide,
  type SplitTabsMode,
  type SplitTabsOptions,
} from '@umstack/core'

export type { ContainerBreakpoint, SplitSide, SplitTabsMode, SplitTabsOptions } from '@umstack/core'

export interface SplitTabsProps extends SplitTabsOptions {
  start: RemixNode
  end: RemixNode
  class?: string
  mix?: MixValue<HTMLDivElement>
}

export function SplitTabs(handle: Handle<SplitTabsProps>) {
  const uid = `um-remix-split-${Math.random().toString(36).slice(2, 9)}`
  let uncontrolledSide: SplitSide = handle.props.defaultActiveSide ?? 'start'
  let mode: SplitTabsMode | undefined
  let startTabNode: HTMLButtonElement | undefined
  let endTabNode: HTMLButtonElement | undefined

  const bind = ref((node: HTMLDivElement, signal: AbortSignal) => {
    const stop = observeSplitTabsMode(
      node,
      () => handle.props.breakpoint,
      nextMode => {
        mode = nextMode
        handle.props.onModeChange?.(nextMode)
        handle.update()
      },
    )
    signal.addEventListener('abort', stop, { once: true })
  })

  const bindStartTab = ref((node: HTMLButtonElement, signal: AbortSignal) => {
    startTabNode = node
    signal.addEventListener('abort', () => { startTabNode = undefined }, { once: true })
  })

  const bindEndTab = ref((node: HTMLButtonElement, signal: AbortSignal) => {
    endTabNode = node
    signal.addEventListener('abort', () => { endTabNode = undefined }, { once: true })
  })

  const selectSide = (next: SplitSide, focusTab = false) => {
    const props = handle.props
    const current = props.activeSide ?? uncontrolledSide
    if (props.activeSide === undefined) {
      uncontrolledSide = next
      handle.update()
    }
    if (focusTab) (next === 'start' ? startTabNode : endTabNode)?.focus()
    if (next !== current) props.onActiveSideChange?.(next)
  }

  return () => {
    const props = handle.props
    const currentSide = props.activeSide ?? uncontrolledSide
    const startSelected = currentSide === 'start'
    const isTabs = mode === 'tabs'

    return (
      <div
        class={cls('split-tabs', props.class)}
        data-breakpoint={isPresetSplitBreakpoint(props.breakpoint) ? props.breakpoint : undefined}
        data-mode={mode}
        style={splitTabsStyle(props)}
        mix={[bind, props.mix]}
      >
        <div
          class="split-tabs-tablist"
          role="tablist"
          aria-label={props.label ?? 'Panels'}
          mix={on('keydown', event => {
            const target = event.currentTarget as Element
            const next = splitTabsNextSide(currentSide, event.key, target)
            if (!next) return
            event.preventDefault()
            selectSide(next, true)
          })}
        >
          <button
            id={`${uid}-tab-start`}
            type="button"
            role="tab"
            class="split-tabs-tab"
            aria-selected={startSelected}
            aria-controls={`${uid}-panel-start`}
            tabIndex={startSelected ? 0 : -1}
            mix={[bindStartTab, on('click', () => selectSide('start'))]}
          >
            {props.startLabel}
          </button>
          <button
            id={`${uid}-tab-end`}
            type="button"
            role="tab"
            class="split-tabs-tab"
            aria-selected={!startSelected}
            aria-controls={`${uid}-panel-end`}
            tabIndex={startSelected ? -1 : 0}
            mix={[bindEndTab, on('click', () => selectSide('end'))]}
          >
            {props.endLabel}
          </button>
        </div>
        <div class="split-tabs-panels">
          <section
            id={`${uid}-panel-start`}
            class="split-tabs-panel"
            data-side="start"
            data-inactive={startSelected ? undefined : 'true'}
            role={isTabs ? 'tabpanel' : 'region'}
            aria-labelledby={isTabs ? `${uid}-tab-start` : undefined}
            aria-label={isTabs ? undefined : props.startLabel}
            hidden={isTabs && !startSelected}
          >
            {props.start}
          </section>
          <section
            id={`${uid}-panel-end`}
            class="split-tabs-panel"
            data-side="end"
            data-inactive={startSelected ? 'true' : undefined}
            role={isTabs ? 'tabpanel' : 'region'}
            aria-labelledby={isTabs ? `${uid}-tab-end` : undefined}
            aria-label={isTabs ? undefined : props.endLabel}
            hidden={isTabs && startSelected}
          >
            {props.end}
          </section>
        </div>
      </div>
    )
  }
}
