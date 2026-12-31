import { createEffect, merge, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { VideoPlayerController, videoPlayerView } from '@umstack/core'
import type { VideoPlayerOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/video-player'

export type { VideoCaptionTrack, VideoPlayerLabels } from '@umstack/core'

export interface VideoPlayerProps extends VideoPlayerOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof VideoPlayerOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function VideoPlayer(props: VideoPlayerProps) {
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  const rest = omit(props, 'src', 'poster', 'title', 'label', 'tracks', 'captionsEnabled', 'defaultCaptionsEnabled', 'activeTrack', 'defaultActiveTrack', 'duration', 'playbackRate', 'defaultPlaybackRate', 'playbackRates', 'preload', 'loop', 'muted', 'defaultMuted', 'crossOrigin', 'playsInline', 'showTranscript', 'onPlayChange', 'onTimeChange', 'onCaptionsChange', 'onPlaybackRateChange', 'onMutedChange', 'onFullscreenChange', 'onError', 'labels', 'i18n', 'class', 'ref')
  // The first render only, also on the server. After that the controller owns everything inside the root.
  const initial = untrack(() => ({ ...videoPlayerView(options), playsInline: props.playsInline, crossOrigin: props.crossOrigin }))
  let root!: HTMLElement
  let controller: VideoPlayerController | undefined
  onSettled(() => {
    const current = controller = new VideoPlayerController(root, () => options)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.src, props.poster, props.title, props.label, props.tracks, props.captionsEnabled, props.activeTrack, props.duration, props.playbackRate, props.playbackRates, props.preload, props.loop, props.muted, props.crossOrigin, props.playsInline, props.showTranscript, props.labels, options.i18n],
    () => { untrack(() => controller?.sync()) },
  )

  return (
    <section
      aria-label={videoPlayerView(options).label}
      {...rest}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      class={['video-player', props.class]}
    >
      <div class="video-player-stage">
        {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- the caption tracks come from the `tracks` option */}
        <video
          class="video-player-media"
          controls
          playsinline={initial.playsInline ?? true}
          preload={initial.preload}
          poster={initial.poster}
          crossorigin={initial.crossOrigin}
          src={initial.src}
        >
          {initial.tracks.map(track => (
            <track kind={track.kind} srclang={track.srcLang} label={track.label} src={track.src} default={track.default} />
          ))}
        </video>
      </div>
    </section>
  )
}
