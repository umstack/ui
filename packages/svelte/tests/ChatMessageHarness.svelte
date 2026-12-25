<script lang="ts">
  import { untrack } from 'svelte'
  import { ChatMessage, ChatMessageList } from '../src/chat-message.js'
  import type { ChatTestProps } from '../../core/test-support/chat-message-contract.js'
  let { initial }: { initial: ChatTestProps } = $props()
  let current: ChatTestProps = $state.raw(untrack(() => initial))
  const { messages, ...options } = $derived(current)
  export function update(next: Partial<ChatTestProps>) { current = { ...current, ...next } }
</script>

<ChatMessageList {...options}>
  {#each messages as { id, text, avatar, action, ...message } (id)}
    {#snippet face()}<b>{avatar}</b>{/snippet}
    {#snippet buttons()}<button type="button">{action}</button>{/snippet}
    <ChatMessage {...message} avatar={avatar ? face : undefined} actions={action ? buttons : undefined}><p>{text}</p></ChatMessage>
  {/each}
</ChatMessageList>
