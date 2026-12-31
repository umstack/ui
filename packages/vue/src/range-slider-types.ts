import type { RangeSliderOptions } from '@umstack/core'

export interface RangeSliderProps extends Omit<RangeSliderOptions, 'onValueChange' | 'onValueCommit' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'> {
  ariaLabel?: string
  ariaLabelledby?: string
  ariaDescribedby?: string
}
