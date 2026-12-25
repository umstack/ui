<script lang="ts">
  import { onDestroy } from 'svelte'
  import { ChatMessage, ChatMessageList } from '@umstack/svelte/chat-message'
  import { CopyButton } from '@umstack/svelte/copy-button'
  import { ChatExample, chatExampleInitials, takeChatInput } from './chat-example'

  const chat = new ChatExample(next => { current = next })
  const { text } = chat
  let current = $state.raw(chat.state)
  onDestroy(() => chat.dispose())

  function submit(event: SubmitEvent) {
    if (current.busy) event.preventDefault()
    else chat.send(takeChatInput(event))
  }
</script>

<div class="chat-example">
  <ChatMessageList
    label={`Svelte: ${text.conversation}`}
    labels={text.list}
    hasOlder={current.hasOlder}
    loadingOlder={current.loadingOlder}
    followOwn
    onLoadOlder={() => chat.loadOlder()}
  >
    {#each current.messages as { id, text: content, ...message } (id)}
      {#snippet avatar()}<span class="chat-example-avatar">{chatExampleInitials(message.author)}</span>{/snippet}
      {#snippet retry()}<button type="button" class="chat-example-button" onclick={() => chat.retry(id)}>{text.retry}</button>{/snippet}
      {#snippet copy()}<CopyButton text={content} label={text.copy} copiedLabel={text.copied} size="sm" variant="light" iconOnly />{/snippet}
      <ChatMessage {...message} {avatar} actions={message.status === 'failed' ? retry : message.variant === 'plain' && !message.status ? copy : undefined}>
        <p>{content}</p>
      </ChatMessage>
    {/each}
  </ChatMessageList>
  <form class="chat-example-form" onsubmit={submit}>
    <input name="message" required autocomplete="off" aria-label={text.input} placeholder={text.placeholder} />
    <button type="submit" class="chat-example-button" disabled={current.busy}>{text.send}</button>
    <button type="button" class="chat-example-button" onclick={() => chat.receive()}>{text.receive}</button>
  </form>
</div>
