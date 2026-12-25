import type { DiffViewerOptions } from '@umstack/core'

export interface DiffViewerProps extends Omit<DiffViewerOptions, 'onViewChange' | 'onCompare'> {}
