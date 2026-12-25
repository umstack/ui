import { createEffect, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { ImageCompareController } from '@umstack/core'
import type { ImageCompareOptions } from '@umstack/core'
import '@umstack/core/css/image-compare'

export type { ImageCompareLabels, ImageCompareOrientation } from '@umstack/core'

export interface ImageCompareProps extends ImageCompareOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof ImageCompareOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function ImageCompare(props: ImageCompareProps) {
  const rest = omit(props, 'beforeSrc', 'beforeAlt', 'afterSrc', 'afterAlt', 'beforeLabel', 'afterLabel', 'label', 'position', 'defaultPosition', 'step', 'orientation', 'disabled', 'readOnly', 'name', 'onPositionChange', 'labels', 'class', 'ref')
  let root!: HTMLElement
  let controller: ImageCompareController | undefined
  onSettled(() => {
    const current = controller = new ImageCompareController(root, () => props)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.beforeSrc, props.beforeAlt, props.afterSrc, props.afterAlt, props.beforeLabel, props.afterLabel, props.label, props.position, props.step, props.orientation, props.disabled, props.readOnly, props.name, props.labels],
    () => { untrack(() => controller?.sync()) },
  )

  return (
    <section
      aria-label={props.label}
      {...rest}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      class={['image-compare', props.class]}
    />
  )
}
