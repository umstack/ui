<script lang="ts">
  import '@umstack/core/css/tabs'
  import { getContext, type Snippet } from 'svelte'
  import { tabsContextKey, type TabsContext } from './tabs-context.js'

  interface Props {
    tabId: string
    hidden?: boolean
    children?: Snippet
  }

  let { tabId, hidden, children }: Props = $props()

  const ctx = getContext<TabsContext | undefined>(tabsContextKey)
  const encodedKey = $derived(encodeURIComponent(tabId))
  const resolvedTabId = $derived(ctx ? `${ctx.baseId}-tab-${encodedKey}` : `tab-${encodedKey}`)
  const resolvedPanelId = $derived(ctx ? `${ctx.baseId}-panel-${encodedKey}` : `panel-${encodedKey}`)
</script>

<div
  class="tab-panel"
  role="tabpanel"
  id={resolvedPanelId}
  aria-labelledby={resolvedTabId}
  data-key={tabId}
  data-hidden={hidden ? 'true' : undefined}
  hidden={hidden || undefined}
>
  {#if children}{@render children()}{/if}
</div>
