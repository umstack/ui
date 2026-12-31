import type { SplitterOptions } from '@umstack/core'

export interface SplitterProps extends Omit<SplitterOptions, 'onSizeChange' | 'onSizeCommit'> {}
