import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, ImageCompareController } from '@umstack/core'
import type { ImageCompareOptions } from '@umstack/core'
import '@umstack/core/css/image-compare'

export type { ImageCompareLabels, ImageCompareOrientation } from '@umstack/core'

export interface ImageCompareProps extends ImageCompareOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function ImageCompare(handle: Handle<ImageCompareProps>) {
  let controller: ImageCompareController | undefined
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new ImageCompareController(node, () => handle.props)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })

  return () => {
    const { id, label, class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return <section id={id} class={cls('image-compare', className)} aria-label={label} mix={[bind, mix]} />
  }
}
