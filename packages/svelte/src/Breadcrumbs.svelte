<script lang="ts">
  import '@umstack/core/css/breadcrumbs'
  import type { BreadcrumbUnderline, Size, Radius } from '@umstack/core/types'
  import type { Snippet } from 'svelte'
  import { useI18n } from './i18n.svelte.js'

  interface Props {
    size?: Size
    radius?: Radius
    color?: string
    underline?: BreadcrumbUnderline
    disabled?: boolean
    children?: Snippet
  }

  let {
    size,
    radius,
    color,
    underline,
    disabled,
    children,
  }: Props = $props()

  const i18n = useI18n()
</script>

<nav aria-label={i18n.t('breadcrumbs.label', 'Breadcrumb')}>
  <ol
    class="breadcrumbs"
    data-size={size}
    data-radius={radius}
    data-color={color}
    data-underline={underline}
    data-disabled={disabled ? 'true' : undefined}
  >
    {#if children}
      {@render children()}
    {/if}
  </ol>
</nav>
