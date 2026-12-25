import type { HTMLAttributes } from 'svelte/elements'
import type { CommentThreadOptions } from '@umstack/core'

export interface CommentThreadProps extends CommentThreadOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | keyof CommentThreadOptions> {}

export { default as CommentThread } from './CommentThread.svelte'
export type { CommentCounts, CommentItem, CommentReplyEvent, CommentResolveEvent, CommentThreadLabels, CommentThreadOptions } from '@umstack/core'
