import type { Snippet } from 'svelte'
import type { HTMLAttributes } from 'svelte/elements'
import type { ChatMessageListOptions, ChatMessageOptions } from '@umstack/core'

export interface ChatMessageProps
  extends ChatMessageOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | keyof ChatMessageOptions> {
  /** Decorative, because the author is named in text. */
  avatar?: Snippet
  actions?: Snippet
  /** Ready content. The component never parses HTML or Markdown. */
  children?: Snippet
}
export interface ChatMessageListProps
  extends ChatMessageListOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | keyof ChatMessageListOptions> {
  /** ChatMessage components in a keyed each block, oldest first. */
  children?: Snippet
}

export { default as ChatMessage } from './ChatMessage.svelte'
export { default as ChatMessageList } from './ChatMessageList.svelte'
export type { ChatMessageLabels, ChatMessageListLabels, ChatMessageSource, ChatMessageStatus } from '@umstack/core'
