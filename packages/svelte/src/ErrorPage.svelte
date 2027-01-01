<script lang="ts">
  import { onMount } from 'svelte'
  import { connectResultPage, resolveErrorPage } from '@umstack/core'
  import type { ErrorPageProps } from './result-page.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/result-page'

  let {
    code, title, description, details, referenceId, headingLevel, size, variant,
    labels, i18n: propsI18n, focusTitle, onReconnect, icon, actions, children, class: className, ...rest
  }: ErrorPageProps = $props()

  const id = $props.id()
  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  const view = $derived(resolveErrorPage({ code, title, description, details, referenceId, headingLevel, size, variant, labels, i18n }))
  const headingTag = $derived(`h${view.headingLevel}`)

  let root: HTMLElement
  onMount(() => connectResultPage(root, () => ({ code, focusTitle, onReconnect })))
</script>

<section
  {...rest}
  bind:this={root}
  class={['result-page', className]}
  data-status={view.status}
  data-tone={view.tone}
  data-size={view.size}
  data-variant={view.variant}
  aria-labelledby={`${id}-title`}
  aria-describedby={view.description ? `${id}-description` : undefined}
>
  <div class="result-page-icon" aria-hidden="true">
    {#if icon}
      {@render icon()}
    {:else}
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {#each view.iconPaths as d (d)}<path {d} />{/each}
      </svg>
    {/if}
  </div>
  {#if view.code}<span class="result-page-code">{view.code}</span>{/if}
  <div class="result-page-body">
    <svelte:element this={headingTag} id={`${id}-title`} class="result-page-title" tabindex={focusTitle ? -1 : undefined}>{view.title}</svelte:element>
    {#if view.description}<p id={`${id}-description`} class="result-page-description">{view.description}</p>{/if}
    {#if view.details}<p class="result-page-details">{view.details}</p>{/if}
  </div>
  {#if actions || children}
    <div class="result-page-actions">
      {#if actions}{@render actions()}{/if}
      {#if children}{@render children()}{/if}
    </div>
  {/if}
</section>
