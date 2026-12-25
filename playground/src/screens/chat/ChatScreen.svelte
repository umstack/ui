<script lang="ts">
  import { onDestroy, untrack } from 'svelte'
  import { Button } from '@umstack/svelte/button'
  import { ChatMessage, ChatMessageList } from '@umstack/svelte/chat-message'
  import { Input } from '@umstack/svelte/input'
  import ScreenFrame from '../ScreenFrame.svelte'
  import { focusAfterUpdate, nextLevel, type ScreenProps } from '../screen'
  import { chatLabels, chatTexts, createChat, formatTime, loadChat, startChat, type ChatData, type ChatEntry } from './chat'

  let { locale = 'en', headingLevel = 1, load = loadChat }: ScreenProps<ChatData> = $props()

  let root = $state<HTMLElement>()
  let conversation = $state.raw(startChat())
  const texts = $derived(chatTexts[locale])
  const labels = $derived(chatLabels[locale])
  const chat = createChat(untrack(() => locale), next => { conversation = next })
  onDestroy(chat.stop)

  /** Runs an action and returns to the question field. */
  function andFocus(action: () => unknown) {
    action()
    focusAfterUpdate(() => root, 'input')
  }
</script>

{#snippet retry(entry: ChatEntry)}
  <Button size="sm" variant="light" onclick={() => andFocus(() => chat.retry(entry.id))}>{texts.retry}</Button>
{/snippet}

<ScreenFrame {...texts} {locale} {headingLevel} {load} onData={chat.open}>
  <div bind:this={root} class="screen-stack">
    <ChatMessageList label={texts.messages} labels={labels.list}>
      {#each conversation.entries as entry (entry.id)}
        {#snippet actions()}{@render retry(entry)}{/snippet}
        <ChatMessage
          author={entry.from === 'user' ? texts.you : texts.assistant}
          side={entry.from === 'user' ? 'end' : 'start'}
          time={formatTime(locale, entry.date)}
          dateTime={entry.date}
          status={entry.from === 'user' || entry.status !== 'sent' ? entry.status : undefined}
          sources={entry.sources}
          labels={labels.message}
          actions={entry.status === 'failed' ? actions : undefined}
        >
          {entry.text}
        </ChatMessage>
      {/each}
    </ChatMessageList>
    <svelte:element this={`h${nextLevel(headingLevel)}`} class="screen-heading">{texts.prompts}</svelte:element>
    <div class="screen-row">
      {#each conversation.prompts as prompt (prompt)}<Button size="sm" variant="flat" onclick={() => chat.send(prompt)}>{prompt}</Button>{/each}
    </div>
    <form
      class="screen-row screen-row-end"
      novalidate
      onsubmit={event => {
        event.preventDefault()
        andFocus(() => chat.send())
      }}
    >
      <div class="screen-grow">
        <Input label={texts.question} autoComplete="off" clearable={false} errorMessage={conversation.error} bind:value={() => conversation.draft, (draft = '') => chat.write(draft)} />
      </div>
      <Button type="submit" color="primary">{texts.send}</Button>
      <Button variant="light" onclick={() => andFocus(chat.reset)}>{texts.newChat}</Button>
    </form>
  </div>
</ScreenFrame>
