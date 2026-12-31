<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { ChatMessageListController, chatLatestIcon, chatMessageListLabels } from '@umstack/core'
  import type { ChatMessageListOptions } from '@umstack/core'
  import type { ChatMessageListProps } from './chat-message.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/chat-message'

  let {
    label, hasOlder, loadingOlder, onLoadOlder, followOwn, disableAnimation, labels, i18n: propsI18n, class: className, children, ...rest
  }: ChatMessageListProps = $props()

  let root: HTMLElement
  let controller: ChatMessageListController | undefined
  const contextI18n = useI18n(() => root)
  const resolvedI18n = $derived(propsI18n ?? contextI18n.current)
  const options: ChatMessageListOptions = $derived({ label, hasOlder, loadingOlder, onLoadOlder, followOwn, disableAnimation, labels, i18n: resolvedI18n })
  const names = $derived(chatMessageListLabels(labels, resolvedI18n))

  onMount(() => {
    controller = new ChatMessageListController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<section {...rest} bind:this={root} class={['chat-message-list', className]} aria-label={label}>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -- Without it, the keyboard cannot scroll the messages in every browser. -->
  <div class="chat-message-list-viewport" role="group" aria-label={names.messages} tabindex="0">
    <button type="button" class="chat-message-list-older" hidden={!hasOlder} aria-disabled={loadingOlder ? 'true' : undefined}>
      {loadingOlder ? names.loadingOlder : names.loadOlder}
    </button>
    <div class="chat-message-list-items">{@render children?.()}</div>
  </div>
  <!-- svelte-ignore a11y_consider_explicit_label -- The controller writes the text, which can include a count. -->
  <button type="button" class="chat-message-list-latest" hidden>
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d={chatLatestIcon} /></svg>
    <span></span>
  </button>
  <div class="chat-message-list-status" aria-live="polite"></div>
</section>
