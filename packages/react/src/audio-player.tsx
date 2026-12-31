import { useLayoutEffect, useRef, useState, type HTMLAttributes, type Ref } from 'react'
import { AudioPlayerController, audioPlayerView, cls } from '@umstack/core'
import type { AudioPlayerOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/audio-player'

export type { AudioMarker, AudioPlayerLabels } from '@umstack/core'

export interface AudioPlayerProps extends AudioPlayerOptions, Omit<HTMLAttributes<HTMLElement>, keyof AudioPlayerOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

export function AudioPlayer(props: AudioPlayerProps) {
  const contextI18n = useI18n()
  const options = { ...props, i18n: props.i18n ?? contextI18n }
  const {
    src, title, subtitle, label, duration, playbackRate, defaultPlaybackRate, playbackRates, markers, currentTime,
    preload, loop, muted, defaultMuted, skipSeconds, onPlayChange, onTimeChange, onPlaybackRateChange, onMutedChange,
    onMarkerSelect, onError, labels, i18n, className, ref, ...rest
  } = props
  const root = useRef<HTMLElement>(null)
  const latest = useRef(options)
  const controller = useRef<AudioPlayerController>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useLayoutEffect(() => {
    latest.current = options
    controller.current?.sync()
  })
  useLayoutEffect(() => {
    const current = controller.current ??= new AudioPlayerController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  const view = audioPlayerView(options)
  // The first render only, also on the server. After that the controller owns everything inside the root.
  const [content] = useState(() => (
    <>
      {(view.title || view.subtitle) && (
        <div className="audio-player-header">
          {view.title && <p className="audio-player-title">{view.title}</p>}
          {view.subtitle && <p className="audio-player-subtitle">{view.subtitle}</p>}
        </div>
      )}
      {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- an application gives a text version of its audio next to the player */}
      <audio className="audio-player-media" controls preload={view.preload} src={view.src} />
    </>
  ))

  return (
    <section aria-label={view.label} {...rest} ref={mergedRef} className={cls('audio-player', className)}>
      {content}
    </section>
  )
}
