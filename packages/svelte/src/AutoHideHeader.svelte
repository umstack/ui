<script lang="ts">
  import '@umstack/core/css/auto-hide-header'
  import { AutoHideHeaderController, cls } from '@umstack/core'
  import type { AutoHideHeaderProps } from './auto-hide-header.js'

  let {
    threshold,
    delta,
    scrollTarget,
    disabled,
    bordered,
    blurred,
    onHiddenChange,
    children,
    class: className,
    ...rest
  }: AutoHideHeaderProps = $props()

  let headerEl: HTMLElement | undefined = $state()
  let controller: AutoHideHeaderController | undefined

  $effect(() => {
    const el = headerEl
    if (!el) return
    const next = new AutoHideHeaderController(() => ({
      threshold,
      delta,
      scrollTarget,
      disabled,
      bordered,
      blurred,
      onHiddenChange,
    }))
    controller = next
    next.connect(el)
    return () => {
      next.disconnect()
      controller = undefined
    }
  })

  $effect(() => {
    void threshold
    void delta
    void scrollTarget
    void disabled
    controller?.sync()
  })
</script>

<header
  bind:this={headerEl}
  {...rest}
  class={cls('auto-hide-header', className as string | undefined)}
  data-bordered={bordered ? '' : undefined}
  data-blurred={blurred ? '' : undefined}
>
  {@render children?.()}
</header>
