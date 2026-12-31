import type { HTMLAttributes, Ref } from 'react'
import { cls, RangeSliderController } from '@umstack/core'
import type { RangeSliderOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/range-slider'

export type { RangeSliderLabels, RangeSliderOptions, RangeSliderValue } from '@umstack/core'

export interface RangeSliderProps extends RangeSliderOptions, Omit<HTMLAttributes<HTMLDivElement>, keyof RangeSliderOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLDivElement>
}

export function RangeSlider(props: RangeSliderProps) {
  const {
    value, defaultValue, min, max, step, minDistance, startName, endName, label, description, showValue, formatOptions,
    color, size, disabled, locale, labels, i18n, onValueChange, onValueCommit,
    'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby, 'aria-describedby': ariaDescribedby,
    className, ref, ...rest
  } = props
  const view = useView(props, ref, RangeSliderController)

  return <div {...rest} {...view} className={cls('slider range-slider', className)} />
}
