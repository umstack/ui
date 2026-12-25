<script lang="ts">
  import '@umstack/core/css/container-visibility'
  import { untrack } from 'svelte'
  import { cls, observeContainerVisibility, usesCustomContainerRange } from '@umstack/core'
  import type { ContainerVisibilityProps } from './container-visibility.js'

  let {
    above,
    below,
    minWidth,
    maxWidth,
    mode = 'show',
    defaultVisible = true,
    onVisibilityChange,
    children,
    class: className,
    ...rest
  }: ContainerVisibilityProps = $props()

  let rootEl: HTMLDivElement | undefined = $state()
  let visible = $state(untrack(() => defaultVisible))
  const custom = $derived(usesCustomContainerRange({ minWidth, maxWidth }))

  $effect(() => {
    const el = rootEl
    if (!el) return
    void above
    void below
    void minWidth
    void maxWidth
    void mode
    return untrack(() => observeContainerVisibility(
      el,
      () => ({ above, below, minWidth, maxWidth, mode, defaultVisible, onVisibilityChange }),
      next => { visible = next },
    ))
  })
</script>

<div
  bind:this={rootEl}
  {...rest}
  class={cls('container-visibility', className as string | undefined)}
  data-above={above}
  data-below={below}
  data-mode={mode === 'hide' ? 'hide' : undefined}
  data-custom-range={custom ? '' : undefined}
  data-visible={visible ? 'true' : 'false'}
>
  <div class="container-visibility-content" hidden={custom ? !visible : undefined}>
    {@render children?.()}
  </div>
</div>
