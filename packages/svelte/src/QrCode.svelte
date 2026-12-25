<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { QrCodeController } from '@umstack/core'
  import type { QrCodeOptions } from '@umstack/core'
  import type { QrCodeProps } from './qr-code.js'
  import '@umstack/core/css/qr-code'

  let {
    value, level, size, quietZone, label, caption, showDownload, downloadName, onDownload, labels,
    class: className, ...rest
  }: QrCodeProps = $props()

  let root: HTMLElement
  let controller: QrCodeController | undefined
  const options: QrCodeOptions = $derived({
    value, level, size, quietZone, label, caption, showDownload, downloadName, onDownload, labels,
  })

  onMount(() => {
    controller = new QrCodeController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<figure {...rest} bind:this={root} class={['qr-code', className]}></figure>
