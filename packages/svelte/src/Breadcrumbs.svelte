<script lang="ts">
  import '@umstack/core/css/breadcrumbs'
  import { BreadcrumbsCollapseController, type BreadcrumbsCollapseOptions } from '@umstack/core'
  import type { BreadcrumbUnderline, Size, Radius } from '@umstack/core/types'
  import type { Snippet } from 'svelte'
  import { useI18n } from './i18n.svelte.js'

  interface Props extends BreadcrumbsCollapseOptions {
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
    maxItems,
    itemsBeforeCollapse,
    itemsAfterCollapse,
    expandLabel,
    collapsedMenuLabel,
    children,
  }: Props = $props()

  let listEl: HTMLOListElement | undefined = $state()

  $effect(() => {
    const list = listEl
    if (!list || maxItems === undefined) return
    const options: BreadcrumbsCollapseOptions = {
      maxItems,
      itemsBeforeCollapse,
      itemsAfterCollapse,
      expandLabel,
      collapsedMenuLabel,
    }
    const controller = new BreadcrumbsCollapseController(list, options)
    controller.connect()
    return () => controller.disconnect()
  })

  const i18n = useI18n()
</script>

<nav aria-label={i18n.t('breadcrumbs.label', 'Breadcrumb')}>
  <ol
    bind:this={listEl}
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
