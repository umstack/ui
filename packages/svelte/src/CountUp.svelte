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
  let display = $state(untrack(() => formatCountUpValue(value, options)))
  let animating = $state(false)

  onMount(() => {
    controller = new CountUpController({
      getOptions: () => options,
      getElement: () => root,
      onFrame: (text, isAnimating) => {
        display = text
        animating = isAnimating
      },
    })
    controller.connect()
    return () => controller?.disconnect()
  })

  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<span {...rest} bind:this={root} class={['count-up', className]} data-animating={animating ? '' : undefined}>{display}</span>
