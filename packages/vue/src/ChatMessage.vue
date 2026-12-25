<script setup lang="ts">
import { computed } from 'vue'
import { chatMessageView } from '@umstack/core'
import type { ChatMessageProps } from './chat-message-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/chat-message'

const props = defineProps<ChatMessageProps>()
/** The default slot takes ready content. The avatar is decorative, because the author is named in text. */
const slots = defineSlots<{ default?: () => unknown; avatar?: () => unknown; actions?: () => unknown }>()
const i18n = useI18n()
const view = computed(() => chatMessageView({ ...props, i18n: props.i18n ?? i18n.value }))
</script>

<template>
  <article
    class="chat-message"
    :aria-label="view.name"
    :data-side="view.side"
    :data-variant="view.variant"
    :data-status="status"
    :data-continued="continued ? '' : undefined"
  >
    <div v-if="slots.avatar" class="chat-message-avatar" aria-hidden="true"><slot name="avatar" /></div>
    <div class="chat-message-main">
      <div class="chat-message-header">
        <span class="chat-message-author" dir="auto">{{ author }}</span>
        <time v-if="time" class="chat-message-time" :datetime="dateTime">{{ time }}</time>
      </div>
      <div class="chat-message-body" dir="auto"><slot /></div>
      <div v-if="view.sources.length" class="chat-message-sources">
        <span class="chat-message-sources-label" aria-hidden="true">{{ view.labels.sources }}</span>
        <ol role="list" :aria-label="view.labels.sources">
          <li v-for="({ title, href, external }, index) in view.sources" :key="index">
            <a
              v-if="href"
              class="chat-message-source"
              :href="href"
              :target="external ? '_blank' : undefined"
              :rel="external ? 'noopener noreferrer' : undefined"
            ><span class="chat-message-source-number" aria-hidden="true">{{ index + 1 }}</span>{{ title }}<span v-if="external" class="chat-message-source-note"> ({{ view.labels.newTab }})</span></a>
            <span v-else class="chat-message-source"><span class="chat-message-source-number" aria-hidden="true">{{ index + 1 }}</span>{{ title }}</span>
          </li>
        </ol>
      </div>
      <div class="chat-message-footer">
        <span v-if="status" class="chat-message-status">
          <svg v-if="view.statusIcon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path :d="view.statusIcon" /></svg>
          <span v-else class="chat-message-dots" aria-hidden="true"><span /><span /><span /></span>
          {{ view.statusText }}
        </span>
        <div v-if="slots.actions" class="chat-message-actions" role="group" :aria-label="view.labels.actions"><slot name="actions" /></div>
      </div>
    </div>
  </article>
</template>
