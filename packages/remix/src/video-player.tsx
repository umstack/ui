import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, VideoPlayerController } from '@umstack/core'
import type { VideoPlayerOptions } from '@umstack/core'
import '@umstack/core/css/video-player'

export type { VideoCaptionTrack, VideoPlayerLabels } from '@umstack/core'

export interface VideoPlayerProps extends VideoPlayerOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function VideoPlayer(handle: Handle<VideoPlayerProps>) {
  let controller: VideoPlayerController | undefined
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new VideoPlayerController(node, () => handle.props)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })

  return () => {
    const { id, label, title, class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return <section id={id} class={cls('video-player', className)} aria-label={label ?? title} mix={[bind, mix]} />
  }
}
