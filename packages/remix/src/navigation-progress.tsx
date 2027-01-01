import '@umstack/core/css/navigation-progress'
import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import {
  cls,
  NavigationProgressController,
  type NavigationApiLike,
  type NavigationProgressOptions,
  type NavigationProgressPosition,
  type NavigationProgressSnapshot,
} from '@umstack/core'
import { useI18n } from './i18n.js'

export type {
  NavigationApiLike,
  NavigationProgressOptions,
  NavigationProgressPosition,
  NavigationProgressSnapshot,
}

export interface NavigationProgressProps extends NavigationProgressOptions {
  class?: string
  mix?: MixValue<HTMLDivElement>
}

export function NavigationProgress(handle: Handle<NavigationProgressProps>) {
  const i18n = useI18n(handle)
  let controller: NavigationProgressController | undefined
  let barEl: HTMLDivElement | undefined
  let rendering = false
  let snapshot: NavigationProgressSnapshot = new NavigationProgressController(handle.props, () => {}).snapshot

  const syncBar = () => {
    barEl?.style.setProperty('--navigation-progress-scale', String(snapshot.value / 100))
  }

  const bind = ref((_node: HTMLDivElement, signal) => {
    controller = new NavigationProgressController(handle.props, next => {
      snapshot = next
      syncBar()
      if (!rendering && !handle.signal.aborted) void handle.update()
    })
    controller.connect()
    snapshot = controller.snapshot
    syncBar()
    signal.addEventListener('abort', () => {
      controller?.disconnect()
      controller = undefined
    }, { once: true })
  })

  const bindBar = ref((node: HTMLDivElement, signal) => {
    barEl = node
    syncBar()
    signal.addEventListener('abort', () => { barEl = undefined }, { once: true })
  })

  return () => {
    const props = handle.props
    rendering = true
    try {
      controller?.update(props)
      if (controller) snapshot = controller.snapshot
    } finally {
      rendering = false
    }
    syncBar()
    const mix = props.mix
      ? (Array.isArray(props.mix) ? [bind, ...props.mix] : [bind, props.mix])
      : bind
    return (
      <div
        role="progressbar"
        class={cls('navigation-progress', props.class)}
        aria-label={props.label ?? i18n().t('navigation.pageLoading', 'Page loading')}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={snapshot.value}
        aria-hidden={!snapshot.visible ? 'true' : 'false'}
        data-position={props.position ?? 'fixed'}
        data-color={props.color ?? 'primary'}
        data-visible={snapshot.visible ? 'true' : undefined}
        mix={mix}
      >
        <div class="navigation-progress-bar" mix={bindBar} />
      </div>
    )
  }
}
