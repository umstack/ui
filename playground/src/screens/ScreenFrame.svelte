<script lang="ts" generics="T">
  import { onMount, type Snippet } from 'svelte'
  import { Alert } from '@umstack/svelte/alert'
  import { Button } from '@umstack/svelte/button'
  import { EmptyState } from '@umstack/svelte/empty-state'
  import { Skeleton } from '@umstack/svelte/skeleton'
  import { loadScreen, nextLevel, screenTexts, type HeadingLevel, type LoadScreen, type ScreenLocale, type ScreenState } from './screen'
  import './screen.css'

  interface Props {
    title: string
    subtitle: string
    emptyTitle: string
    emptyText: string
    /** News for the reader, such as "Saved". It is also announced. */
    message?: string
    locale: ScreenLocale
    headingLevel: HeadingLevel
    load: LoadScreen<T>
    onData: (data: T) => void
    children: Snippet
  }

  /** Title, message line, and the loading, error and empty states of a screen. */
  let { title, subtitle, emptyTitle, emptyText, message = '', locale, headingLevel, load, onData, children }: Props = $props()

  const texts = $derived(screenTexts[locale])
  let status = $state<ScreenState<T>['status']>('loading')
  let section: HTMLElement
  let stop: (() => void) | undefined

  function start() {
    stop?.()
    stop = loadScreen(load, locale, state => {
      if (state.status === 'ready') onData(state.data)
      status = state.status
    })
  }
  function retry() {
    // The button goes away, so the screen keeps the focus.
    section.focus()
    start()
  }
  onMount(() => {
    start()
    return () => stop?.()
  })
</script>

<section bind:this={section} class="screen" aria-label={title} tabindex="-1">
  <header>
    <svelte:element this={`h${headingLevel}`} class="screen-title">{title}</svelte:element>
    <p class="screen-text">{subtitle}</p>
  </header>
  <p class="screen-message" role="status">{status === 'ready' ? message : status === 'loading' ? texts.loading : ''}</p>
  {#if status === 'loading'}
    <div class="screen-stack" aria-hidden="true">
      <Skeleton><div class="screen-block"></div></Skeleton>
      <Skeleton><div class="screen-block"></div></Skeleton>
    </div>
  {:else if status === 'error'}
    <Alert color="danger" title={texts.errorTitle}>{texts.errorText}</Alert>
    <div class="screen-row"><Button color="primary" onclick={retry}>{texts.retry}</Button></div>
  {:else if status === 'empty'}
    <EmptyState title={emptyTitle} description={emptyText} headingLevel={nextLevel(headingLevel)}>
      {#snippet action()}<Button color="primary" onclick={retry}>{texts.reload}</Button>{/snippet}
    </EmptyState>
  {:else}
    {@render children()}
  {/if}
</section>
