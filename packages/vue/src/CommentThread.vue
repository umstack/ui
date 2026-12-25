<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { CommentThreadController } from '@umstack/core'
import type { CommentReplyEvent, CommentResolveEvent } from '@umstack/core'
import type { CommentThreadProps } from './comment-thread-types.js'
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
const root = ref<HTMLElement>()
let controller: CommentThreadController | undefined

onMounted(() => {
  controller = new CommentThreadController(root.value!, () => ({
    ...props,
    onReply(event) { emit('reply', event) },
    onResolveChange(event) { if (event.commentId === null) emit('update:resolved', event.resolved); emit('resolveChange', event) },
    onDelete(id) { emit('delete', id) },
  }))
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="comment-thread" :aria-label="label"></section>
</template>
