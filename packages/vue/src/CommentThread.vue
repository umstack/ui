<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { CommentThreadController } from '@umstack/core'
import type { CommentReplyEvent, CommentResolveEvent, CommentThreadOptions } from '@umstack/core'
import type { CommentThreadProps } from './comment-thread-types.js'
import { useServerView } from './server-view.js'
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

const options = (): CommentThreadOptions => ({
  ...props,
  onReply(event) { emit('reply', event) },
  onResolveChange(event) { if (event.commentId === null) emit('update:resolved', event.resolved); emit('resolveChange', event) },
  onDelete(id) { emit('delete', id) },
})
const server = useServerView(() => new CommentThreadController(null, options))
onMounted(() => {
  controller = new CommentThreadController(root.value!, options)
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="comment-thread" v-bind="server?.attributes" :aria-label="label" v-html="server?.html"></section>
</template>
