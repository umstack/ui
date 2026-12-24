<script lang="ts">
  import '@umstack/core/css/tabs'
  import type { TabsVariant, SemanticColor, Size, Radius } from '@umstack/core/types'
  import { setContext, type Snippet } from 'svelte'
  import { tabsContextKey, type TabsContext } from './tabs-context.js'

  interface Props {
    id?: string
    variant?: TabsVariant
    color?: SemanticColor
    size?: Size
    radius?: Radius
    fullWidth?: boolean
    children?: Snippet
  }

  const generatedId = $props.id()

  let {
    id,
    variant,
    color,
    size,
    radius,
    fullWidth,
    children,
  }: Props = $props()

  const baseId = $derived(id ?? `tabs-${generatedId}`)

  setContext<TabsContext>(tabsContextKey, {
    get baseId() {
      return baseId
    },
  })
</script>

<div
  {id}
  class="tabs"
  data-variant={variant}
  data-color={color}
  data-size={size}
  data-radius={radius}
  data-full-width={fullWidth ? '' : undefined}
>
  {#if children}{@render children()}{/if}
</div>
