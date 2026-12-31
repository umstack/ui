<script lang="ts">
  import { CommentThreadController } from '@umstack/core'
  import type { CommentThreadOptions } from '@umstack/core'
  import type { CommentThreadProps } from './comment-thread.js'
  import { useView } from './use-view.svelte.js'
  import ViewContent from './ViewContent.svelte'
  import '@umstack/core/css/comment-thread'

  let {
    comments, label, resolved, defaultResolved, allowCommentResolve, allowNewComment, allowDelete,
    collapseWhenResolved, readOnly, disabled, labels, i18n, onReply, onResolveChange, onDelete, class: className, ...rest
  }: CommentThreadProps = $props()

  let root: HTMLElement
  const options: CommentThreadOptions = $derived({
    comments, label, resolved, defaultResolved, allowCommentResolve, allowNewComment, allowDelete,
    collapseWhenResolved, readOnly, disabled, labels, i18n, onReply, onResolveChange, onDelete,
  })
  const view = useView(() => root, () => options, CommentThreadController)
</script>

<section aria-label={label} {...rest} {...view.attributes} bind:this={root} class={['comment-thread', className]}><ViewContent nodes={view.children} /></section>
