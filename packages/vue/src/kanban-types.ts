import type { KanbanOptions } from '@umstack/core'

export interface KanbanProps extends Omit<KanbanOptions, 'onMove'> {
  /** Names the board. */
  label?: string
}
