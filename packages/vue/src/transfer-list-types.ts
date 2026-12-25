import type { TransferListOptions } from '@umstack/core'

export interface TransferListProps extends TransferListOptions {
  /** Submits one field for each chosen value, in order. */
  name?: string
}
