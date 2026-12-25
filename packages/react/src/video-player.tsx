import { useLayoutEffect, useRef, type HTMLAttributes, type Ref } from 'react'
import { cls, VideoPlayerController } from '@umstack/core'
import type { VideoPlayerOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/video-player'

export type { VideoCaptionTrack, VideoPlayerLabels } from '@umstack/core'

export interface VideoPlayerProps extends VideoPlayerOptions, Omit<HTMLAttributes<HTMLElement>, keyof VideoPlayerOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

export function VideoPlayer(props: VideoPlayerProps) {
  const {
    src, poster, title, label, tracks, captionsEnabled, defaultCaptionsEnabled, activeTrack, defaultActiveTrack,
    duration, playbackRate, defaultPlaybackRate, playbackRates, preload, loop, muted, defaultMuted, playsInline,
    showTranscript, onPlayChange, onTimeChange, onCaptionsChange, onPlaybackRateChange, onFullscreenChange, onError,
    labels, className, ref, ...rest
  } = props
  const root = useRef<HTMLElement>(null)
  const latest = useRef(props)
  const controller = useRef<VideoPlayerController>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useLayoutEffect(() => {
    latest.current = props
    controller.current?.sync()
  })
  useLayoutEffect(() => {
    const current = controller.current ??= new VideoPlayerController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  return <section aria-label={label ?? title} {...rest} ref={mergedRef} className={cls('video-player', className)} />
}
