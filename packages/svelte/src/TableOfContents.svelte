<script lang="ts">
  import '@umstack/core/css/table-of-contents'
  import { untrack } from 'svelte'
  import {
    acceptsSelection,
    cls,
    flattenTocItems,
    resolveTocActiveId,
    TableOfContentsController,
  } from '@umstack/core'
  import type { TableOfContentsProps } from './table-of-contents.js'
  import { useI18n } from './i18n.svelte.js'

  let {
    items,
    label: propsLabel,
    title,
    activeId,
    defaultActiveId,
    offset = 96,
    onActiveChange,
    class: className,
    ...rest
  }: TableOfContentsProps = $props()

  const i18n = useI18n()
  const label = $derived(propsLabel ?? i18n.t('navigation.onThisPage', 'On this page'))
  const flat = $derived(flattenTocItems(items))
  let internalId = $state(untrack(() => defaultActiveId))
  const resolvedId = $derived(resolveTocActiveId(flat, activeId, internalId))
  let controller: TableOfContentsController | undefined

  function selectId(id: string) {
    if (activeId === undefined) internalId = id
    onActiveChange?.(id)
  }

  $effect(() => {
    const nextController = new TableOfContentsController({
      getItems: () => untrack(() => flat),
      getOffset: () => untrack(() => offset),
      onActive: selectId,
    })
    controller = nextController
    untrack(() => nextController.connect())
    return () => {
      nextController.disconnect()
      if (controller === nextController) controller = undefined
    }
  })

  $effect(() => {
    void flat
    void offset
    untrack(() => controller?.refresh())
  })
</script>

<nav {...rest} class={cls('toc', className as string | undefined)} aria-label={rest['aria-label'] ?? label}>
  {#if title}<p class="toc-title">{title}</p>{/if}
  <ol class="toc-list">
    {#each flat as item (item.id)}
      <li class="toc-item">
        <a
          class="toc-link"
          href={`#${item.id}`}
          data-id={item.id}
          data-depth={item.depth > 0 ? String(item.depth) : undefined}
          data-active={item.id === resolvedId ? 'true' : undefined}
          aria-current={item.id === resolvedId ? 'location' : undefined}
          onclick={event => { if (acceptsSelection(event)) controller?.choose(item.id) }}
        >{item.label}</a>
      </li>
    {/each}
  </ol>
</nav>
