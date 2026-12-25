import { useLayoutEffect, useRef, useState, type HTMLAttributes, type Ref } from 'react'
import { cls, VideoPlayerController, videoPlayerView } from '@umstack/core'
import type { VideoPlayerOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/video-player'

export type { VideoCaptionTrack, VideoPlayerLabels } from '@umstack/core'

export interface VideoPlayerProps extends VideoPlayerOptions, Omit<HTMLAttributes<HTMLElement>, keyof VideoPlayerOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

export function VideoPlayer(props: VideoPlayerProps) {
  const contextI18n = useI18n()
  const options = { ...props, i18n: props.i18n ?? contextI18n }
  const {
    src, poster, title, label, tracks, captionsEnabled, defaultCaptionsEnabled, activeTrack, defaultActiveTrack,
    duration, playbackRate, defaultPlaybackRate, playbackRates, preload, loop, muted, defaultMuted, crossOrigin,
    playsInline, showTranscript, onPlayChange, onTimeChange, onCaptionsChange, onPlaybackRateChange, onMutedChange,
    onFullscreenChange, onError,
    labels, i18n, className, ref, ...rest
  } = props
  const root = useRef<HTMLElement>(null)
  const latest = useRef(options)
  const controller = useRef<VideoPlayerController>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useLayoutEffect(() => {
    latest.current = options
    controller.current?.sync()
  })
  useLayoutEffect(() => {
    const current = controller.current ??= new VideoPlayerController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  const view = videoPlayerView(options)
  // The first render only, also on the server. After that the controller owns everything inside the root.
  const [content] = useState(() => (
    <div className="video-player-stage">
      {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- the caption tracks come from the `tracks` option */}
      <video
        className="video-player-media"
        controls
        playsInline={playsInline ?? true}
        preload={view.preload}
        poster={view.poster}
        crossOrigin={crossOrigin}
        src={view.src}
      >
        {view.tracks.map((track, position) => <track key={position} {...track} />)}
      </video>
    </div>
  ))

  return (
    <section aria-label={view.label} {...rest} ref={mergedRef} className={cls('video-player', className)}>
      {content}
    </section>
  )
}
