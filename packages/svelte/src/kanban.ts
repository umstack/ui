import type { Snippet } from 'svelte'
import type { HTMLAttributes } from 'svelte/elements'
import type { KanbanCard, KanbanCardView, KanbanOptions } from '@umstack/core'

export interface KanbanProps extends KanbanOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | keyof KanbanOptions> {
  /** Names the board. */
  label?: string
  /** Replaces the label and description of a card. Links, buttons and fields inside keep their own clicks and keys. */
  renderCard?: Snippet<[KanbanCard, KanbanCardView]>
}

export { default as Kanban } from './Kanban.svelte'
export { moveKanbanCard } from '@umstack/core'
export type { KanbanCard, KanbanCardView, KanbanColumn, KanbanLabels, KanbanMove, KanbanMoveEvent } from '@umstack/core'
