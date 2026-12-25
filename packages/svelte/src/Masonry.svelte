<script lang="ts">
  import '@umstack/core/css/masonry'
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
    const controller = new MasonryController(() => rowUnit)
    controller.connect(el)
    return () => controller.disconnect()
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
