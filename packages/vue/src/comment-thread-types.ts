import type { CommentThreadOptions } from '@umstack/core'

export interface CommentThreadProps extends Omit<CommentThreadOptions, 'onReply' | 'onResolveChange' | 'onDelete'> {}
