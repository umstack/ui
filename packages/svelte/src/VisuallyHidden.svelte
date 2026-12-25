<script lang="ts">
  import '@umstack/core/css/visually-hidden'
  import { cls, normalizeVisuallyHiddenElement } from '@umstack/core'
  import type { VisuallyHiddenProps } from './visually-hidden.js'

  let {
    focusable,
    as = 'span',
    children,
    class: className,
    ...rest
  }: VisuallyHiddenProps = $props()

  const tag = $derived(normalizeVisuallyHiddenElement(as))
</script>

<svelte:element
  this={tag}
  {...rest}
  class={cls('visually-hidden', className as string | undefined)}
  data-focusable={focusable ? '' : undefined}
>
  {@render children?.()}
</svelte:element>
