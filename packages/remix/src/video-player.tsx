import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, VideoPlayerController, videoPlayerView } from '@umstack/core'
import type { VideoPlayerOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/video-player'

export type { VideoCaptionTrack, VideoPlayerLabels } from '@umstack/core'

export interface VideoPlayerProps extends VideoPlayerOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function VideoPlayer(handle: Handle<VideoPlayerProps>) {
  const contextI18n = useI18n(handle)
  const options = () => ({ ...handle.props, i18n: handle.props.i18n ?? contextI18n() })
  let controller: VideoPlayerController | undefined
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new VideoPlayerController(node, options)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })

  // The first render only, also on the server. After that the controller owns everything inside the root.
  const initialProps = options()
  const initial = videoPlayerView(initialProps)

  return () => {
    const { id, class: className, mix } = handle.props
    const view = videoPlayerView(options())
    handle.queueTask(() => controller?.sync())
    return (
      <section id={id} class={cls('video-player', className)} aria-label={view.label} mix={[bind, mix]}>
        <div class="video-player-stage">
          {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- the caption tracks come from the `tracks` option */}
          <video
            class="video-player-media"
            controls
            playsInline={initialProps.playsInline ?? true}
            preload={initial.preload}
            poster={initial.poster}
            crossOrigin={initialProps.crossOrigin}
            src={initial.src}
          >
            {initial.tracks.map((track, position) => (
              <track key={position} kind={track.kind} srcLang={track.srcLang} label={track.label} src={track.src} default={track.default} />
            ))}
          </video>
        </div>
      </section>
    )
  }
}
