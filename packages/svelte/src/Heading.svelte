<script lang="ts">
  import '@umstack/core/css/typography'
  import { cls, normalizeHeadingLevel, resolveHeadingSize, typographyStyle } from '@umstack/core'
  import type { HeadingProps } from './typography.js'

  let {
    level = 2,
    size,
    weight,
    tone,
    align,
    truncate,
    clamp,
    wrap,
    children,
    class: className,
    style,
    ...rest
  }: HeadingProps = $props()

  const safeLevel = $derived(normalizeHeadingLevel(level))
  const tag = $derived(`h${safeLevel}`)
  const resolvedSize = $derived(resolveHeadingSize(safeLevel, size))
  const clampVar = $derived(typographyStyle({ clamp })['--typography-clamp'])
  const mergedStyle = $derived.by(() => {
    const parts: string[] = []
    if (clampVar) parts.push(`--typography-clamp: ${clampVar}`)
    if (style) parts.push(style)
    return parts.length ? parts.join('; ') : undefined
  })
</script>

<svelte:element
  this={tag}
  {...rest}
  class={cls('typography-heading', className as string | undefined)}
  data-size={resolvedSize}
  data-weight={weight}
  data-tone={tone && tone !== 'default' ? tone : undefined}
  data-align={align}
  data-wrap={wrap}
  data-truncate={truncate ? '' : undefined}
  data-clamp={clampVar ? '' : undefined}
  style={mergedStyle}
>
  {@render children?.()}
</svelte:element>
