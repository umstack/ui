<script lang="ts">
  import '@umstack/core/css/navigation-progress'
  import { untrack } from 'svelte'
  import {
    cls,
    NavigationProgressController,
    type NavigationProgressOptions,
    type NavigationProgressSnapshot,
  } from '@umstack/core'
  import type { NavigationProgressProps } from './navigation-progress.js'
  import { useI18n } from './i18n.svelte.js'

  let {
    active,
    value,
    useNavigationApi = true,
    delay = 120,
    position = 'fixed',
    color = 'primary',
    label: propsLabel,
    navigation,
    onProgressChange,
    class: className,
    ...rest
  }: NavigationProgressProps = $props()

  const i18n = useI18n()
  const label = $derived(propsLabel ?? i18n.t('navigation.pageLoading', 'Page loading'))
  const readOptions = (): NavigationProgressOptions => ({
    active, value, useNavigationApi, delay, position, color, label, navigation, onProgressChange,
  })

  let controller: NavigationProgressController | undefined
  let barEl = $state<HTMLDivElement | undefined>(undefined)
  let snapshot = $state<NavigationProgressSnapshot>(
    untrack(() => new NavigationProgressController(readOptions(), () => {}).snapshot),
  )

  $effect(() => {
    barEl?.style.setProperty('--navigation-progress-scale', String(snapshot.value / 100))
  })

  $effect(() => {
    const nextController = new NavigationProgressController(untrack(readOptions), next => {
      snapshot = next
    })
    controller = nextController
    untrack(() => {
      nextController.connect()
      snapshot = nextController.snapshot
    })
    return () => {
      nextController.disconnect()
      if (controller === nextController) controller = undefined
    }
  })

  $effect(() => {
    const opts = readOptions()
    untrack(() => {
      controller?.update(opts)
      if (controller) snapshot = controller.snapshot
    })
  })

  export function start() { controller?.start() }
  export function set(v: number) { controller?.set(v) }
  export function done() { controller?.done() }
  export function reset() { controller?.reset() }
</script>

<div
  {...rest}
  role="progressbar"
  class={cls('navigation-progress', className as string | undefined)}
  aria-label={rest['aria-label'] ?? label}
  aria-valuemin={0}
  aria-valuemax={100}
  aria-valuenow={snapshot.value}
  aria-hidden={!snapshot.visible}
  data-position={position}
  data-color={color}
  data-visible={snapshot.visible ? 'true' : undefined}
>
  <div bind:this={barEl} class="navigation-progress-bar"></div>
</div>
