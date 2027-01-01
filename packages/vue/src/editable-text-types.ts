import type { EditableTextOptions } from '@umstack/core'

export interface EditableTextProps extends Omit<EditableTextOptions, 'onValueChange' | 'onEditingChange' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'> {
  ariaLabel?: string
  ariaLabelledby?: string
  ariaDescribedby?: string
}
