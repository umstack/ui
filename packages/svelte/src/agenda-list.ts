import type { HTMLAttributes } from 'svelte/elements'
import type { AgendaListOptions } from '@umstack/core'

export interface AgendaListProps
  extends AgendaListOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | keyof AgendaListOptions> {}

export { default as AgendaList } from './AgendaList.svelte'
export type { AgendaListLabels, AgendaListMoveEvent, ScheduleEvent } from '@umstack/core'
