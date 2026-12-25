<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { VideoPlayerController } from '@umstack/core'
  import type { VideoPlayerOptions } from '@umstack/core'
  import type { VideoPlayerProps } from './video-player.js'
  import '@umstack/core/css/video-player'

  let {
    src, poster, title, label, tracks, captionsEnabled, defaultCaptionsEnabled, activeTrack, defaultActiveTrack,
    duration, playbackRate, defaultPlaybackRate, playbackRates, preload, loop, muted, defaultMuted, playsInline,
    showTranscript, onPlayChange, onTimeChange, onCaptionsChange, onPlaybackRateChange, onFullscreenChange, onError,
    labels, class: className, ...rest
  }: VideoPlayerProps = $props()

  let root: HTMLElement
  let controller: VideoPlayerController | undefined
  const options: VideoPlayerOptions = $derived({
    src, poster, title, label, tracks, captionsEnabled, defaultCaptionsEnabled, activeTrack, defaultActiveTrack,
    duration, playbackRate, defaultPlaybackRate, playbackRates, preload, loop, muted, defaultMuted, playsInline,
    showTranscript, onPlayChange, onTimeChange, onCaptionsChange, onPlaybackRateChange, onFullscreenChange, onError,
    labels,
  })

  onMount(() => {
    controller = new VideoPlayerController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<section aria-label={label ?? title} {...rest} bind:this={root} class={['video-player', className]}></section>
