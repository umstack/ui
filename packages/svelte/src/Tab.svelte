<script lang="ts">
  import '@umstack/core/css/tabs'
  import { getContext, type Snippet } from 'svelte'
  import { tabsContextKey, type TabsContext } from './tabs-context.js'

  interface Props {
    tabId: string
    selected?: boolean
    disabled?: boolean
    children?: Snippet
  }

  let { tabId, selected, disabled, children }: Props = $props()

  const ctx = getContext<TabsContext | undefined>(tabsContextKey)
  const encodedKey = $derived(encodeURIComponent(tabId))
  const resolvedTabId = $derived(ctx ? `${ctx.baseId}-tab-${encodedKey}` : `tab-${encodedKey}`)
  const resolvedPanelId = $derived(ctx ? `${ctx.baseId}-panel-${encodedKey}` : `panel-${encodedKey}`)
</script>

<button
  type="button"
  class="tab"
  role="tab"
  id={resolvedTabId}
  aria-selected={Boolean(selected)}
  aria-controls={resolvedPanelId}
  data-key={tabId}
  data-selected={selected ? 'true' : undefined}
  data-disabled={disabled ? 'true' : undefined}
  {disabled}
  tabindex={selected ? 0 : -1}
>
  {#if children}{@render children()}{/if}
</button>
