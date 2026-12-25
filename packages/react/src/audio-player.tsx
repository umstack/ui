import { useLayoutEffect, useRef, type HTMLAttributes, type Ref } from 'react'
import { AudioPlayerController, cls } from '@umstack/core'
import type { AudioPlayerOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/audio-player'

export type { AudioMarker, AudioPlayerLabels } from '@umstack/core'

export interface AudioPlayerProps extends AudioPlayerOptions, Omit<HTMLAttributes<HTMLElement>, keyof AudioPlayerOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

export function AudioPlayer(props: AudioPlayerProps) {
  const {
    src, title, subtitle, label, duration, playbackRate, defaultPlaybackRate, playbackRates, markers, currentTime,
    preload, loop, muted, defaultMuted, skipSeconds, onPlayChange, onTimeChange, onPlaybackRateChange, onMarkerSelect,
    onError, labels, className, ref, ...rest
  } = props
  const root = useRef<HTMLElement>(null)
  const latest = useRef(props)
  const controller = useRef<AudioPlayerController>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useLayoutEffect(() => {
    latest.current = props
    controller.current?.sync()
  })
  useLayoutEffect(() => {
    const current = controller.current ??= new AudioPlayerController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  return <section aria-label={label ?? title} {...rest} ref={mergedRef} className={cls('audio-player', className)} />
}
