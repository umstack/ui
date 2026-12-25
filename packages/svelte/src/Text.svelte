<script lang="ts">
  import '@umstack/core/css/typography'
  import { cls, normalizeTextElement, typographyStyle } from '@umstack/core'
  import type { TextProps } from './typography.js'

  let {
    as = 'p',
    size = 'md',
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
  }: TextProps = $props()

  const tag = $derived(normalizeTextElement(as))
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
  class={cls('typography-text', className as string | undefined)}
  data-size={size}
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
