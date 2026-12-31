import type { RichSelectOptions } from '@umstack/core'

export interface RichSelectProps extends Omit<RichSelectOptions, 'onSelectionChange' | 'onOpenChange' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'> {
  ariaLabel?: string
  ariaLabelledby?: string
  ariaDescribedby?: string
}
