import type { Handle, MixValue } from '@remix-run/component'
import { cls, RangeSliderController } from '@umstack/core'
import type { RangeSliderOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/range-slider'

export type { RangeSliderLabels, RangeSliderOptions, RangeSliderValue } from '@umstack/core'

export interface RangeSliderProps extends RangeSliderOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLDivElement>
}

export function RangeSlider(handle: Handle<RangeSliderProps>) {
  const render = useView(handle, RangeSliderController)

  return () => {
    const { id, class: className, mix } = handle.props
    const { attributes, content, bind } = render()
    return <div id={id} class={cls('slider range-slider', className)} {...attributes} mix={[bind, mix]}>{content}</div>
  }
}
