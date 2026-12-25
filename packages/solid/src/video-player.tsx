import { createEffect, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { VideoPlayerController } from '@umstack/core'
import type { VideoPlayerOptions } from '@umstack/core'
import '@umstack/core/css/video-player'

export type { VideoCaptionTrack, VideoPlayerLabels } from '@umstack/core'

export interface VideoPlayerProps extends VideoPlayerOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof VideoPlayerOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function VideoPlayer(props: VideoPlayerProps) {
  const rest = omit(props, 'src', 'poster', 'title', 'label', 'tracks', 'captionsEnabled', 'defaultCaptionsEnabled', 'activeTrack', 'defaultActiveTrack', 'duration', 'playbackRate', 'defaultPlaybackRate', 'playbackRates', 'preload', 'loop', 'muted', 'defaultMuted', 'playsInline', 'showTranscript', 'onPlayChange', 'onTimeChange', 'onCaptionsChange', 'onPlaybackRateChange', 'onFullscreenChange', 'onError', 'labels', 'class', 'ref')
  let root!: HTMLElement
  let controller: VideoPlayerController | undefined
  onSettled(() => {
    const current = controller = new VideoPlayerController(root, () => props)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.src, props.poster, props.title, props.label, props.tracks, props.captionsEnabled, props.activeTrack, props.duration, props.playbackRate, props.playbackRates, props.preload, props.loop, props.muted, props.playsInline, props.showTranscript, props.labels],
    () => { untrack(() => controller?.sync()) },
  )

  return (
    <section
      aria-label={props.label ?? props.title}
      {...rest}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      class={['video-player', props.class]}
    />
  )
}
