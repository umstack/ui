import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { AudioPlayerController, audioPlayerView, cls } from '@umstack/core'
import type { AudioPlayerOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/audio-player'

export type { AudioMarker, AudioPlayerLabels } from '@umstack/core'

export interface AudioPlayerProps extends AudioPlayerOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function AudioPlayer(handle: Handle<AudioPlayerProps>) {
  const contextI18n = useI18n(handle)
  const options = () => ({ ...handle.props, i18n: handle.props.i18n ?? contextI18n() })
  let controller: AudioPlayerController | undefined
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new AudioPlayerController(node, options)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })

  // The first render only, also on the server. After that the controller owns everything inside the root.
  const initial = audioPlayerView(options())

  return () => {
    const { id, class: className, mix } = handle.props
    const view = audioPlayerView(options())
    handle.queueTask(() => controller?.sync())
    return (
      <section id={id} class={cls('audio-player', className)} aria-label={view.label} mix={[bind, mix]}>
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
}
