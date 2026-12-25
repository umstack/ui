<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { AudioPlayerController } from '@umstack/core'
  import type { AudioPlayerOptions } from '@umstack/core'
  import type { AudioPlayerProps } from './audio-player.js'
  import '@umstack/core/css/audio-player'

  let {
    src, title, subtitle, label, duration, playbackRate, defaultPlaybackRate, playbackRates, markers, currentTime,
    preload, loop, muted, defaultMuted, skipSeconds, onPlayChange, onTimeChange, onPlaybackRateChange, onMarkerSelect,
    onError, labels, class: className, ...rest
  }: AudioPlayerProps = $props()

  let root: HTMLElement
  let controller: AudioPlayerController | undefined
  const options: AudioPlayerOptions = $derived({
    src, title, subtitle, label, duration, playbackRate, defaultPlaybackRate, playbackRates, markers, currentTime,
    preload, loop, muted, defaultMuted, skipSeconds, onPlayChange, onTimeChange, onPlaybackRateChange, onMarkerSelect,
    onError, labels,
  })

  onMount(() => {
    controller = new AudioPlayerController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<section aria-label={label ?? title} {...rest} bind:this={root} class={['audio-player', className]}></section>
