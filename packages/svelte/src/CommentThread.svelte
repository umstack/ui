<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { CommentThreadController } from '@umstack/core'
  import type { CommentThreadOptions } from '@umstack/core'
  import type { CommentThreadProps } from './comment-thread.js'
  import '@umstack/core/css/comment-thread'

  let {
    comments, label, resolved, defaultResolved, allowCommentResolve, allowNewComment,
    collapseWhenResolved, readOnly, disabled, labels, onReply, onResolveChange, onDelete, class: className, ...rest
  }: CommentThreadProps = $props()

  let root: HTMLElement
  let controller: CommentThreadController | undefined
  const options: CommentThreadOptions = $derived({
    comments, label, resolved, defaultResolved, allowCommentResolve, allowNewComment,
    collapseWhenResolved, readOnly, disabled, labels, onReply, onResolveChange, onDelete,
  })

  onMount(() => {
    controller = new CommentThreadController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => { options; untrack(() => controller?.sync()) })
</script>

<section aria-label={label} {...rest} bind:this={root} class={['comment-thread', className]}></section>
