<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { VideoPlayerController, videoPlayerView } from '@umstack/core'
  import type { VideoPlayerOptions } from '@umstack/core'
  import type { VideoPlayerProps } from './video-player.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/video-player'

  let {
    src, poster, title, label, tracks, captionsEnabled, defaultCaptionsEnabled, activeTrack, defaultActiveTrack,
    duration, playbackRate, defaultPlaybackRate, playbackRates, preload, loop, muted, defaultMuted, crossOrigin,
    playsInline, showTranscript, onPlayChange, onTimeChange, onCaptionsChange, onPlaybackRateChange, onMutedChange,
    onFullscreenChange, onError, labels, i18n, class: className, ...rest
  }: VideoPlayerProps = $props()

  let root: HTMLElement | undefined = $state()
  const contextI18n = useI18n(() => root)
  let controller: VideoPlayerController | undefined
  const options: VideoPlayerOptions = $derived({
    src, poster, title, label, tracks, captionsEnabled, defaultCaptionsEnabled, activeTrack, defaultActiveTrack,
    duration, playbackRate, defaultPlaybackRate, playbackRates, preload, loop, muted, defaultMuted, crossOrigin,
    playsInline, showTranscript, onPlayChange, onTimeChange, onCaptionsChange, onPlaybackRateChange, onMutedChange,
    onFullscreenChange, onError, labels,
    i18n: i18n ?? contextI18n.current,
  })
  const view = $derived(videoPlayerView(options))
  // The first render only, also on the server. After that the controller owns everything inside the root.
  const initial = untrack(() => ({ ...view, playsInline, crossOrigin }))

  onMount(() => {
    controller = new VideoPlayerController(root!, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<section aria-label={view.label} {...rest} bind:this={root} class={['video-player', className]}>
  <div class="video-player-stage">
    <!-- svelte-ignore a11y_media_has_caption (the application passes the tracks) -->
    <video
      class="video-player-media"
      controls
      playsinline={initial.playsInline ?? true}
      preload={initial.preload}
      poster={initial.poster}
      crossorigin={initial.crossOrigin}
      src={initial.src}
    >
      {#each initial.tracks as track}
        <track kind={track.kind} srclang={track.srcLang} label={track.label} src={track.src} default={track.default} />
      {/each}
    </video>
  </div>
</section>
