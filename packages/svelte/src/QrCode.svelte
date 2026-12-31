<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { QrCodeController, qrCodeStyle, qrCodeView } from '@umstack/core'
  import type { QrCodeOptions } from '@umstack/core'
  import type { QrCodeProps } from './qr-code.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/qr-code'

  let {
    value, level, size, quietZone, label, caption, showDownload, downloadName, onDownload, labels, i18n,
    class: className, ...rest
  }: QrCodeProps = $props()

  let root: HTMLElement | undefined = $state()
  const contextI18n = useI18n(() => root)
  let controller: QrCodeController | undefined
  const options: QrCodeOptions = $derived({
    value, level, size, quietZone, label, caption, showDownload, downloadName, onDownload, labels,
    i18n: i18n ?? contextI18n.current,
  })
  const view = $derived(qrCodeView(options))
  // The first render only, also on the server. After that the controller owns everything inside the root.
  const initial = untrack(() => view)

  onMount(() => {
    controller = new QrCodeController(root!, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<figure
  data-status={view.status}
  data-level={view.level}
  data-version={view.version}
  {...rest}
  bind:this={root}
  class={['qr-code', className]}
  style:--qr-code-size={qrCodeStyle(options)['--qr-code-size']}
>
  <div class="qr-code-frame">
    {#if initial.path}
      <svg
        class="qr-code-svg"
        role="img"
        aria-label={initial.label}
        width={initial.size}
        height={initial.size}
        viewBox={`0 0 ${initial.modules} ${initial.modules}`}
        shape-rendering="crispEdges"
      >
        <rect class="qr-code-bg" width={initial.modules} height={initial.modules} />
        <path class="qr-code-modules" d={initial.path} />
      </svg>
    {:else}
      <p class="qr-code-message">{initial.message}</p>
    {/if}
  </div>
  {#if initial.caption}<figcaption class="qr-code-caption">{initial.caption}</figcaption>{/if}
</figure>
