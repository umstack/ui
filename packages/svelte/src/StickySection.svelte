<script lang="ts">
  import '@umstack/core/css/sticky-section'
  import { StickySectionController, cls, stickySectionScrolls, stickySectionStyle } from '@umstack/core'
  import type { StickySectionProps } from './sticky-section.js'

  let {
    label,
    maxHeight,
    scrollMargin,
    headerOffset,
    footerOffset,
    bordered,
    header,
    footer,
    children,
    class: className,
    style,
    ...rest
  }: StickySectionProps = $props()

  let sectionEl: HTMLElement | undefined = $state()
  let controller: StickySectionController | undefined

  const mergedStyle = $derived.by(() => {
    const vars = stickySectionStyle({ maxHeight, scrollMargin, headerOffset, footerOffset })
    const parts: string[] = []
    for (const [k, v] of Object.entries(vars)) {
      if (v !== undefined) parts.push(`${k}: ${v}`)
    }
    if (style) parts.push(style)
    return parts.length ? parts.join('; ') : undefined
  })

  $effect(() => {
    const el = sectionEl
    if (!el) return
    const next = new StickySectionController()
    controller = next
    next.connect(el)
    return () => {
      next.disconnect()
      controller = undefined
    }
  })

  $effect(() => {
    // A new style string replaces the bar heights too.
    void mergedStyle
    controller?.syncBarHeights()
  })
</script>

<section
  bind:this={sectionEl}
  {...rest}
  class={cls('sticky-section', className as string | undefined)}
  aria-label={label ?? rest['aria-label']}
  data-scrollable={stickySectionScrolls({ maxHeight }) ? '' : undefined}
  data-bordered={bordered ? '' : undefined}
  style={mergedStyle}
>
  {#if header}
    <header class="sticky-section-header">{@render header()}</header>
  {/if}
  <div class="sticky-section-body">{@render children?.()}</div>
  {#if footer}
    <footer class="sticky-section-footer">{@render footer()}</footer>
  {/if}
</section>
