<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { CommentThreadController } from '@umstack/core'
  import type { CommentThreadOptions } from '@umstack/core'
  import type { CommentThreadProps } from './comment-thread.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/comment-thread'

  let {
    comments, label, resolved, defaultResolved, allowCommentResolve, allowNewComment, allowDelete,
    collapseWhenResolved, readOnly, disabled, labels, i18n, onReply, onResolveChange, onDelete, class: className, ...rest
  }: CommentThreadProps = $props()

  let root: HTMLElement | undefined = $state()
  const contextI18n = useI18n(() => root)
  let controller: CommentThreadController | undefined
  const options: CommentThreadOptions = $derived({
    comments, label, resolved, defaultResolved, allowCommentResolve, allowNewComment, allowDelete,
    collapseWhenResolved, readOnly, disabled, labels, i18n: i18n ?? contextI18n.current, onReply, onResolveChange, onDelete,
  })

  // The first content, for server rendering. It stays the same, so later updates leave the elements to the controller.
  const server = untrack(() => new CommentThreadController(null, () => options).server())

  onMount(() => {
    controller = new CommentThreadController(root!, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => { options; untrack(() => controller?.sync()) })
</script>

<section {...server.attributes} aria-label={label} {...rest} bind:this={root} class={['comment-thread', className]}>{@html server.html}</section>
