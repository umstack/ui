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
  let controller: NavigationProgressController | undefined
  let rendering = false
  let snapshot: NavigationProgressSnapshot = new NavigationProgressController(handle.props, () => {}).snapshot

  const bind = ref((_node: HTMLDivElement, signal) => {
    controller = new NavigationProgressController(handle.props, next => {
      snapshot = next
      if (!rendering && !handle.signal.aborted) void handle.update()
    })
    controller.connect()
    snapshot = controller.snapshot
    signal.addEventListener('abort', () => {
      controller?.disconnect()
      controller = undefined
    }, { once: true })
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
    const mix = props.mix
      ? (Array.isArray(props.mix) ? [bind, ...props.mix] : [bind, props.mix])
      : bind
    return (
      <div
        role="progressbar"
        class={cls('navigation-progress', props.class)}
        aria-label={props.label ?? 'Page loading'}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={snapshot.value}
        aria-hidden={!snapshot.visible ? 'true' : 'false'}
        data-position={props.position ?? 'fixed'}
        data-color={props.color ?? 'primary'}
        data-visible={snapshot.visible ? 'true' : undefined}
        mix={mix}
      >
        <div class="navigation-progress-bar" style={`--navigation-progress-scale:${snapshot.value / 100}`} />
      </div>
    )
  }
}
