<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { ImageCompareController } from '@umstack/core'
  import type { ImageCompareOptions } from '@umstack/core'
  import type { ImageCompareProps } from './image-compare.js'
  import '@umstack/core/css/image-compare'

  let {
    beforeSrc, beforeAlt, afterSrc, afterAlt, beforeLabel, afterLabel, label, position, defaultPosition, step,
    orientation, disabled, readOnly, name, onPositionChange, labels, class: className, ...rest
  }: ImageCompareProps = $props()

  let root: HTMLElement
  let controller: ImageCompareController | undefined
  const options: ImageCompareOptions = $derived({
    beforeSrc, beforeAlt, afterSrc, afterAlt, beforeLabel, afterLabel, label, position, defaultPosition, step,
    orientation, disabled, readOnly, name, onPositionChange, labels,
  })

  onMount(() => {
    controller = new ImageCompareController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<section aria-label={label} {...rest} bind:this={root} class={['image-compare', className]}></section>
