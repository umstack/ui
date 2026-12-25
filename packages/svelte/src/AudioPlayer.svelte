<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { AudioPlayerController, audioPlayerView } from '@umstack/core'
  import type { AudioPlayerOptions } from '@umstack/core'
  import type { AudioPlayerProps } from './audio-player.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/audio-player'

  let {
    src, title, subtitle, label, duration, playbackRate, defaultPlaybackRate, playbackRates, markers, currentTime,
    preload, loop, muted, defaultMuted, skipSeconds, onPlayChange, onTimeChange, onPlaybackRateChange, onMutedChange,
    onMarkerSelect, onError, labels, i18n, class: className, ...rest
  }: AudioPlayerProps = $props()

  let root: HTMLElement | undefined = $state()
  const contextI18n = useI18n(() => root)
  let controller: AudioPlayerController | undefined
  const options: AudioPlayerOptions = $derived({
    src, title, subtitle, label, duration, playbackRate, defaultPlaybackRate, playbackRates, markers, currentTime,
    preload, loop, muted, defaultMuted, skipSeconds, onPlayChange, onTimeChange, onPlaybackRateChange, onMutedChange,
    onMarkerSelect, onError, labels,
    i18n: i18n ?? contextI18n.current,
  })
  const view = $derived(audioPlayerView(options))
  // The first render only, also on the server. After that the controller owns everything inside the root.
  const initial = untrack(() => view)

  onMount(() => {
    controller = new AudioPlayerController(root!, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<section aria-label={view.label} {...rest} bind:this={root} class={['audio-player', className]}>
  {#if initial.title || initial.subtitle}
    <div class="audio-player-header">
      {#if initial.title}<p class="audio-player-title">{initial.title}</p>{/if}
      {#if initial.subtitle}<p class="audio-player-subtitle">{initial.subtitle}</p>{/if}
    </div>
  {/if}
  <audio class="audio-player-media" controls preload={initial.preload} src={initial.src}></audio>
</section>
