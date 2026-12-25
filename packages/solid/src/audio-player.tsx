import { createEffect, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { AudioPlayerController } from '@umstack/core'
import type { AudioPlayerOptions } from '@umstack/core'
import '@umstack/core/css/audio-player'

export type { AudioMarker, AudioPlayerLabels } from '@umstack/core'

export interface AudioPlayerProps extends AudioPlayerOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof AudioPlayerOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function AudioPlayer(props: AudioPlayerProps) {
  const rest = omit(props, 'src', 'title', 'subtitle', 'label', 'duration', 'playbackRate', 'defaultPlaybackRate', 'playbackRates', 'markers', 'currentTime', 'preload', 'loop', 'muted', 'defaultMuted', 'skipSeconds', 'onPlayChange', 'onTimeChange', 'onPlaybackRateChange', 'onMarkerSelect', 'onError', 'labels', 'class', 'ref')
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
      aria-label={props.label ?? props.title}
      {...rest}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      class={['audio-player', props.class]}
    />
  )
}
