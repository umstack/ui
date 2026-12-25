import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { AudioPlayerController, cls } from '@umstack/core'
import type { AudioPlayerOptions } from '@umstack/core'
import '@umstack/core/css/audio-player'

export type { AudioMarker, AudioPlayerLabels } from '@umstack/core'

export interface AudioPlayerProps extends AudioPlayerOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function AudioPlayer(handle: Handle<AudioPlayerProps>) {
  let controller: AudioPlayerController | undefined
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new AudioPlayerController(node, () => handle.props)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })

  return () => {
    const { id, label, title, class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return <section id={id} class={cls('audio-player', className)} aria-label={label ?? title} mix={[bind, mix]} />
  }
}
