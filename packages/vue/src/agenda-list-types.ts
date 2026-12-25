import type { AgendaListOptions } from '@umstack/core'

export interface AgendaListProps
  extends Omit<AgendaListOptions, 'onSelectEvent' | 'onEventMove'> {}
