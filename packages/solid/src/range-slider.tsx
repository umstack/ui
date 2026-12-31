import { omit } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { RangeSliderController } from '@umstack/core'
import type { RangeSliderOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/range-slider'

export type { RangeSliderLabels, RangeSliderOptions, RangeSliderValue } from '@umstack/core'

export interface RangeSliderProps extends RangeSliderOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof RangeSliderOptions | 'children' | 'ref'> {
  ref?: (element: HTMLDivElement) => void
}

export function RangeSlider(props: RangeSliderProps) {
  const rest = omit(props,
    'value', 'defaultValue', 'min', 'max', 'step', 'minDistance', 'startName', 'endName', 'label', 'description',
    'showValue', 'formatOptions', 'color', 'size', 'disabled', 'locale', 'labels', 'i18n', 'onValueChange',
    'onValueCommit', 'aria-label', 'aria-labelledby', 'aria-describedby', 'class', 'ref')
  const view = useView(
    props,
    () => [
      props.value, props.min, props.max, props.step, props.minDistance, props.startName, props.endName, props.label,
      props.description, props.showValue, props.formatOptions, props.color, props.size, props.disabled, props.locale,
      props.labels, props['aria-label'], props['aria-labelledby'], props['aria-describedby'],
    ],
    RangeSliderController,
  )

  return (
    <div {...rest} {...view.attributes} ref={view.ref} class={['slider range-slider', props.class]}>
      {view.children()}
    </div>
  )
}
