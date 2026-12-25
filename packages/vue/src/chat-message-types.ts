import type { ChatMessageListOptions, ChatMessageOptions } from '@umstack/core'

export interface ChatMessageProps extends ChatMessageOptions {}
export interface ChatMessageListProps extends Omit<ChatMessageListOptions, 'onLoadOlder'> {}
