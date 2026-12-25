<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { CountUpController, formatCountUpValue, type CountUpOptions } from '@umstack/core'
  import type { CountUpProps } from './count-up.js'
  import '@umstack/core/css/count-up'

  let {
    value, from, duration, easing, locale, decimals, formatOptions,
    prefix, suffix, startOnVisible, disableAnimation, invalidLabel, onComplete,
    class: className, ...rest
  }: CountUpProps = $props()

  let root: HTMLSpanElement
  let controller: CountUpController | undefined
  const options: CountUpOptions = $derived({
    value, from, duration, easing, locale, decimals, formatOptions,
    prefix, suffix, startOnVisible, disableAnimation, invalidLabel, onComplete,
  })
  let shown = $state.raw(untrack(() => {
    const finalText = formatCountUpValue(value, options)
    return { text: finalText, animating: false, finalText }
  }))

  onMount(() => {
    controller = new CountUpController({
      getOptions: () => options,
      getElement: () => root,
      onFrame: (text, animating, finalText) => { shown = { text, animating, finalText } },
    })
    controller.connect()
    return () => controller?.disconnect()
  })

  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<span {...rest} bind:this={root} class={['count-up', className]} data-animating={shown.animating ? '' : undefined}>
  {#if shown.animating}
    <span aria-hidden="true">{shown.text}</span>
    <span class="count-up-final">{shown.finalText}</span>
  {:else}
    {shown.text}
  {/if}
</span>
