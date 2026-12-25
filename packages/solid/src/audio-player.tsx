import { createEffect, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { AudioPlayerController, audioPlayerView } from '@umstack/core'
import type { AudioPlayerOptions } from '@umstack/core'
import '@umstack/core/css/audio-player'

export type { AudioMarker, AudioPlayerLabels } from '@umstack/core'

export interface AudioPlayerProps extends AudioPlayerOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof AudioPlayerOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function AudioPlayer(props: AudioPlayerProps) {
  const rest = omit(props, 'src', 'title', 'subtitle', 'label', 'duration', 'playbackRate', 'defaultPlaybackRate', 'playbackRates', 'markers', 'currentTime', 'preload', 'loop', 'muted', 'defaultMuted', 'skipSeconds', 'onPlayChange', 'onTimeChange', 'onPlaybackRateChange', 'onMutedChange', 'onMarkerSelect', 'onError', 'labels', 'class', 'ref')
  // The first render only, also on the server. After that the controller owns everything inside the root.
  const initial = untrack(() => audioPlayerView(props))
  let root!: HTMLElement
  let controller: AudioPlayerController | undefined
  onSettled(() => {
    const current = controller = new AudioPlayerController(root, () => props)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.src, props.title, props.subtitle, props.label, props.duration, props.playbackRate, props.playbackRates, props.markers, props.currentTime, props.preload, props.loop, props.muted, props.skipSeconds, props.labels],
    () => { untrack(() => controller?.sync()) },
  )

  return (
    <section
      aria-label={audioPlayerView(props).label}
      {...rest}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      class={['audio-player', props.class]}
    >
      {(initial.title || initial.subtitle) && (
        <div class="audio-player-header">
          {initial.title && <p class="audio-player-title">{initial.title}</p>}
          {initial.subtitle && <p class="audio-player-subtitle">{initial.subtitle}</p>}
        </div>
      )}
      {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- an application gives a text version of its audio next to the player */}
      <audio class="audio-player-media" controls preload={initial.preload} src={initial.src} />
    </section>
  )
}
