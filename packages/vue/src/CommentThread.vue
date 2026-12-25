<script setup lang="ts">
import { CommentThreadController } from '@umstack/core'
import type { CommentReplyEvent, CommentResolveEvent, CommentThreadOptions } from '@umstack/core'
import type { CommentThreadProps } from './comment-thread-types.js'
import { useView, ViewRoot } from './use-view.js'
import '@umstack/core/css/comment-thread'

const props = withDefaults(defineProps<CommentThreadProps>(), {
  resolved: undefined,
  defaultResolved: undefined,
  allowCommentResolve: undefined,
  allowNewComment: undefined,
  collapseWhenResolved: undefined,
  readOnly: undefined,
  disabled: undefined,
})
const emit = defineEmits<{
  reply: [event: CommentReplyEvent]
  'update:resolved': [resolved: boolean]
  resolveChange: [event: CommentResolveEvent]
  delete: [commentId: string]
}>()
const content = useView<CommentThreadProps, CommentThreadOptions>(props, {
  onReply(event) { emit('reply', event) },
  onResolveChange(event) { if (event.commentId === null) emit('update:resolved', event.resolved); emit('resolveChange', event) },
  onDelete(id) { emit('delete', id) },
}, CommentThreadController)
</script>

<template>
  <ViewRoot :binding="content" class="comment-thread" :aria-label="label" />
</template>
