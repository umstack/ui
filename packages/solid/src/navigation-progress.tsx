import '@umstack/core/css/navigation-progress'
import { createEffect, createSignal, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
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

export interface NavigationProgressProps
  extends NavigationProgressOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, 'color' | 'children' | 'class'> {
  class?: string
}

export function NavigationProgress(props: NavigationProgressProps) {
  const i18n = useI18n()
  const label = () => props.label ?? i18n().t('navigation.pageLoading', 'Page loading')
  const rest = omit(
    props,
    'active', 'value', 'useNavigationApi', 'delay', 'position', 'color', 'label',
    'navigation', 'onProgressChange', 'class', 'aria-label',
  )

  const readOptions = (): NavigationProgressOptions => ({
    active: props.active,
    value: props.value,
    useNavigationApi: props.useNavigationApi,
    delay: props.delay,
    position: props.position,
    color: props.color,
    label: label(),
    navigation: props.navigation,
    onProgressChange: props.onProgressChange,
  })

  let controller: NavigationProgressController | undefined
  let barEl: HTMLDivElement | undefined
  const [snapshot, setSnapshot] = createSignal<NavigationProgressSnapshot>(
    untrack(() => new NavigationProgressController(readOptions(), () => {}).snapshot),
  )

  createEffect(
    () => snapshot().value,
    val => { barEl?.style.setProperty('--navigation-progress-scale', String(val / 100)) },
  )

  onSettled(() => {
    controller = new NavigationProgressController(untrack(readOptions), setSnapshot)
    controller.connect()
    setSnapshot(controller.snapshot)
    return () => {
      controller?.disconnect()
      controller = undefined
    }
  })

  createEffect(readOptions, opts => {
    controller?.update(opts)
    if (controller) setSnapshot(controller.snapshot)
  })

  return (
    <div
      {...rest}
      role="progressbar"
      class={cls('navigation-progress', props.class)}
      aria-label={props['aria-label'] ?? label()}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={snapshot().value}
      aria-hidden={snapshot().visible ? 'false' : 'true'}
      data-position={props.position ?? 'fixed'}
      data-color={props.color ?? 'primary'}
      data-visible={snapshot().visible ? 'true' : undefined}
    >
      <div ref={el => { barEl = el; el.style.setProperty('--navigation-progress-scale', String(untrack(snapshot).value / 100)) }} class="navigation-progress-bar" />
    </div>
  )
}
