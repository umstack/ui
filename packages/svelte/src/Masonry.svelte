<script lang="ts">
  import '@umstack/core/css/masonry'
  import { untrack } from 'svelte'
  import { MasonryController, cls, masonryStyle } from '@umstack/core'
  import type { MasonryProps } from './masonry.js'

  let {
    columns,
    minItemWidth,
    gap,
    rowUnit = 1,
    children,
    class: className,
    style,
    ...rest
  }: MasonryProps = $props()

  let rootEl: HTMLDivElement | undefined = $state()
  let controller: MasonryController | undefined
  const vars = $derived(masonryStyle({ columns, minItemWidth, gap }))
  const mergedStyle = $derived.by(() => {
    const parts: string[] = []
    for (const [k, v] of Object.entries(vars)) {
      if (v !== undefined) parts.push(`${k}: ${v}`)
    }
    if (style) parts.push(style)
    return parts.length ? parts.join('; ') : undefined
  })

  $effect(() => {
    const el = rootEl
    if (!el) return
    const next = new MasonryController(() => rowUnit)
    controller = next
    untrack(() => next.connect(el))
    return () => {
      next.disconnect()
      controller = undefined
    }
  })

  $effect(() => {
    void mergedStyle
    void rowUnit
    controller?.layout()
  })
</script>

<div
  bind:this={rootEl}
  {...rest}
  class={cls('masonry', className as string | undefined)}
  data-auto-fit={vars['--masonry-min'] !== undefined ? '' : undefined}
  style={mergedStyle}
>
  {@render children?.()}
</div>
