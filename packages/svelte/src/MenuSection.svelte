<script lang="ts">
  import '@umstack/core/css/menu'
  import type { Snippet } from 'svelte'

  interface Props {
    title?: string
    'aria-label'?: string
    children?: Snippet
  }

  let {
    title,
    'aria-label': ariaLabel,
    children,
  }: Props = $props()

  const titleId = $props.id()
</script>

<div
  class="menu-section"
  role="group"
  aria-label={title ? undefined : ariaLabel}
  aria-labelledby={title ? titleId : undefined}
>
  {#if title}<div id={titleId} class="menu-section-title">{title}</div>{/if}
  {#if children}{@render children()}{/if}
</div>
