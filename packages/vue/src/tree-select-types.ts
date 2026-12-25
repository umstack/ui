import type { InputVariant, Radius, Size, TreeSelectOptions } from '@umstack/core'

export interface TreeSelectProps extends TreeSelectOptions {
  variant?: InputVariant
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  /** The form receives one entry per selected key. */
  name?: string
}
