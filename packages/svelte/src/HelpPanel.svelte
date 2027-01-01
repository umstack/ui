<script lang="ts">
  import '@umstack/core/css/help-panel'
  import { untrack } from 'svelte'
  import { buildHelpPanelView, cls, HelpPanelController } from '@umstack/core'
  import type { HelpPanelProps } from './help-panel.js'
  import { useI18n } from './i18n.svelte.js'

  let {
    contexts,
    pageKey,
    open,
    defaultOpen = true,
    mode = 'inline',
    label,
    labels,
    i18n: propsI18n,
    onOpenChange,
    class: className,
    ...rest
  }: HelpPanelProps = $props()

  let internalOpen = $state(untrack(() => Boolean(defaultOpen)))
  const resolvedOpen = $derived(open !== undefined ? open : internalOpen)
  let query = $state('')
  let scope = $state<'current' | 'all'>('current')
  let asideEl: HTMLElement | undefined = $state()
  let controller: HelpPanelController | undefined

  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  const view = $derived(buildHelpPanelView({ contexts, pageKey, labels, i18n }, query, scope))

  function setOpen(next: boolean) {
    if (open === undefined) internalOpen = next
    onOpenChange?.(next)
  }

  $effect(() => {
    const aside = asideEl
    if (!aside) return
    const nextController = new HelpPanelController({
      root: aside,
      getOpen: () => untrack(() => resolvedOpen),
      requestClose: () => setOpen(false),
    })
    controller = nextController
    untrack(() => nextController.connect())
    return () => {
      nextController.disconnect()
      if (controller === nextController) controller = undefined
    }
  })

  $effect(() => {
    const ctx = view.context
    const lbls = view.labels
    untrack(() => controller?.syncContext(ctx, lbls))
  })
</script>

<aside
  {...rest}
  bind:this={asideEl}
  class={cls('help-panel', className as string | undefined)}
  aria-label={rest['aria-label'] ?? label ?? view.labels.panel}
  data-mode={mode}
  hidden={!resolvedOpen}
>
  <div class="help-panel-header">
    <div class="help-panel-title-wrap">
      <h2 class="help-panel-title">{view.context?.title ?? view.labels.panel}</h2>
      {#if view.context?.summary}<p class="help-panel-summary">{view.context.summary}</p>{/if}
    </div>
    <button type="button" class="help-panel-close" aria-label={view.labels.close} onclick={() => setOpen(false)}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M18 6L6 18M6 6l12 12" />
      </svg>
    </button>
  </div>

  <div class="help-panel-controls">
    <input
      type="search"
      class="help-panel-search"
      aria-label={view.labels.search}
      placeholder={view.labels.searchPlaceholder}
      bind:value={query}
    />
    <div class="help-panel-scope">
      <button type="button" class="help-panel-scope-btn" aria-pressed={scope === 'current' && !view.isSearching} onclick={() => { scope = 'current' }}>
        {view.labels.currentPage}
      </button>
      <button type="button" class="help-panel-scope-btn" aria-pressed={scope === 'all' || view.isSearching} onclick={() => { scope = 'all' }}>
        {view.labels.allTopics}
      </button>
    </div>
  </div>

  <div class="help-panel-body">
    {#if view.articles.length === 0}
      <p class="help-panel-empty">{view.labels.empty}</p>
    {:else}
      <div class="help-panel-articles">
        {#each view.articles as article (`${article.contextTitle ?? ''}-${article.id}`)}
          <details class="help-panel-article" open={article.defaultOpen || view.isSearching || undefined}>
            <summary class="help-panel-article-summary">
              {article.title}{#if article.contextTitle}<span class="help-panel-article-context">{article.contextTitle}</span>{/if}
            </summary>
            <p class="help-panel-article-body">{article.body}</p>
          </details>
        {/each}
      </div>
    {/if}

    {#if view.links.length > 0 && !view.isSearching}
      <div>
        <p class="help-panel-section-heading">{view.labels.linksHeading}</p>
        <ul class="help-panel-links">
          {#each view.links as link, index (`${link.href}-${index}`)}
            <li>
              <a class="help-panel-link" href={link.href} target={link.external ? '_blank' : undefined} rel={link.external ? 'noopener noreferrer' : undefined}>
                {link.label}
              </a>
            </li>
          {/each}
        </ul>
      </div>
    {/if}

    {#if view.shortcuts.length > 0 && !view.isSearching}
      <div>
        <p class="help-panel-section-heading">{view.labels.shortcutsHeading}</p>
        <ul class="help-panel-shortcuts">
          {#each view.shortcuts as sc, index (`${sc.keys}-${index}`)}
            <li class="help-panel-shortcut">
              <span>{sc.label}</span>
              <kbd class="help-panel-kbd">{sc.keys}</kbd>
            </li>
          {/each}
        </ul>
      </div>
    {/if}
  </div>
</aside>
