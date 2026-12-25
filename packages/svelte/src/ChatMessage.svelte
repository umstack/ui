<script lang="ts">
  import { chatMessageView } from '@umstack/core'
  import type { ChatMessageProps } from './chat-message.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/chat-message'

  let {
    author, time, dateTime, side, variant, status, statusText, continued, sources, labels, i18n: propsI18n,
    avatar, actions, class: className, children, ...rest
  }: ChatMessageProps = $props()

  const contextI18n = useI18n()
  const resolvedI18n = $derived(propsI18n ?? contextI18n.current)
  const view = $derived(chatMessageView({ author, time, side, variant, status, statusText, sources, labels, i18n: resolvedI18n }))
</script>

<article
  {...rest}
  class={['chat-message', className]}
  aria-label={view.name}
  data-side={view.side}
  data-variant={view.variant}
  data-status={status}
  data-continued={continued ? '' : undefined}
>
  {#if avatar}<div class="chat-message-avatar" aria-hidden="true">{@render avatar()}</div>{/if}
  <div class="chat-message-main">
    <div class="chat-message-header">
      <span class="chat-message-author" dir="auto">{author}</span>
      {#if time}<time class="chat-message-time" datetime={dateTime}>{time}</time>{/if}
    </div>
    <div class="chat-message-body" dir="auto">{@render children?.()}</div>
    {#if view.sources.length}
      <div class="chat-message-sources">
        <span class="chat-message-sources-label" aria-hidden="true">{view.labels.sources}</span>
        <!-- svelte-ignore a11y_no_redundant_roles -- Safari drops list semantics without markers. -->
        <ol role="list" aria-label={view.labels.sources}>
          {#each view.sources as { title, href, external }, index (index)}
            <li>
              {#if href}
                <a class="chat-message-source" {href} target={external ? '_blank' : undefined} rel={external ? 'noopener noreferrer' : undefined}><span class="chat-message-source-number" aria-hidden="true">{index + 1}</span>{title}{#if external}<span class="chat-message-source-note">{` (${view.labels.newTab})`}</span>{/if}</a>
              {:else}
                <span class="chat-message-source"><span class="chat-message-source-number" aria-hidden="true">{index + 1}</span>{title}</span>
              {/if}
            </li>
          {/each}
        </ol>
      </div>
    {/if}
    <div class="chat-message-footer">
      {#if status}
        <span class="chat-message-status">
          {#if view.statusIcon}
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d={view.statusIcon} /></svg>
          {:else}
            <span class="chat-message-dots" aria-hidden="true"><span></span><span></span><span></span></span>
          {/if}
          {view.statusText}
        </span>
      {/if}
      {#if actions}<div class="chat-message-actions" role="group" aria-label={view.labels.actions}>{@render actions()}</div>{/if}
    </div>
  </div>
</article>
