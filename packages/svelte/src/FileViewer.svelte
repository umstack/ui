<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { cls, FileViewerController, fileViewerDownloadIcon } from '@umstack/core'
  import type { FileViewerOptions } from '@umstack/core'
  import type { FileViewerProps } from './file-viewer.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/file-viewer'

  let {
    files,
    index,
    defaultIndex,
    label,
    labels,
    i18n: propsI18n,
    hideDownload,
    maxTextSize,
    renderers,
    fetchFile,
    onIndexChange,
    onFileError,
    class: className,
    ...rest
  }: FileViewerProps = $props()

  let root: HTMLElement | undefined = $state()
  const contextI18n = useI18n(() => root)
  const resolvedI18n = $derived(propsI18n ?? contextI18n.current)
  function viewerOptions(): FileViewerOptions {
    return { files, index, defaultIndex, label, labels, i18n: resolvedI18n, hideDownload, maxTextSize, renderers, fetchFile }
  }

  const controller = new FileViewerController(untrack(viewerOptions))
  let version = $state(0)

  const view = $derived.by(() => {
    version
    controller.sync(viewerOptions())
    return controller.view
  })

  $effect(() => {
    view
    untrack(() => controller.update())
  })

  onMount(() => controller.connect(root!, {
    onIndexChange: (next) => onIndexChange?.(next),
    onFileError: (error) => onFileError?.(error),
    render: () => { version++ },
  }))
</script>

{#snippet icon(path: string)}
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d={path} /></svg>
{/snippet}

<section
  {...rest}
  bind:this={root}
  class={cls('file-viewer', className as string | undefined)}
  aria-label={view.label}
  data-status={view.status}
>
  <div class="file-viewer-header">
    <div class="file-viewer-title">
      <bdi class="file-viewer-name">{view.name}</bdi>
      <span class="file-viewer-meta">{view.meta}</span>
    </div>
    <div class="file-viewer-tools" role="group" aria-label={view.toolsLabel}>
      {#each view.tools as tool (tool.action)}
        <button
          type="button"
          class="file-viewer-tool"
          data-file-action={tool.action}
          aria-label={tool.label}
          title={tool.label}
          aria-disabled={tool.disabled ? 'true' : undefined}
        >{#if tool.icon}{@render icon(tool.icon)}{:else}{tool.text}{/if}</button>
      {/each}
      {#if view.download}
        <a
          class="file-viewer-tool"
          data-file-action="download"
          href={view.download.href}
          download={view.download.name}
          target={view.download.external ? '_blank' : undefined}
          rel={view.download.external ? 'noopener noreferrer' : undefined}
          aria-label={view.download.label}
          title={view.download.label}
          aria-disabled={view.download.busy || !view.download.href ? 'true' : undefined}
        >{@render icon(fileViewerDownloadIcon)}</a>
      {/if}
    </div>
  </div>
  <div class="file-viewer-body">
    <div class="file-viewer-stage"></div>
    {#if view.message}
      <div class="file-viewer-message">
        <p>{view.message}</p>
        {#if view.retry}
          <button type="button" class="file-viewer-retry" data-file-action="retry">{view.retry}</button>
        {/if}
      </div>
    {/if}
  </div>
  {#if view.notice}
    <p class="file-viewer-notice">{view.notice}</p>
  {/if}
  <p class="file-viewer-status" role="status">{view.announcement}</p>
</section>
