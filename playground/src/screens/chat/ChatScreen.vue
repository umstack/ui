<script setup lang="ts">
import { computed, onBeforeUnmount, shallowRef, useTemplateRef } from 'vue'
import { Button } from '@umstack/vue/button'
import { ChatMessage, ChatMessageList } from '@umstack/vue/chat-message'
import { Input } from '@umstack/vue/input'
import ScreenFrame from '../ScreenFrame.vue'
import { focusAfterUpdate, nextLevel, type HeadingLevel, type LoadScreen, type ScreenLocale } from '../screen'
import { chatLabels, chatTexts, createChat, formatTime, loadChat, startChat, type ChatData } from './chat'

const { locale = 'en', headingLevel = 1, load = loadChat } = defineProps<{
  locale?: ScreenLocale
  headingLevel?: HeadingLevel
  load?: LoadScreen<ChatData>
}>()

const root = useTemplateRef<HTMLElement>('root')
const state = shallowRef(startChat())
const texts = computed(() => chatTexts[locale])
const labels = computed(() => chatLabels[locale])
const chat = createChat(locale, next => { state.value = next })
onBeforeUnmount(chat.stop)

/** Runs an action and returns to the question field. */
function andFocus(action: () => unknown) {
  action()
  focusAfterUpdate(() => root.value, 'input')
}
</script>

<template>
  <ScreenFrame
    :title="texts.title" :subtitle="texts.subtitle" :empty-title="texts.emptyTitle" :empty-text="texts.emptyText"
    :locale="locale" :heading-level="headingLevel" :load="load" @data="chat.open"
  >
    <div ref="root" class="screen-stack">
      <ChatMessageList :label="texts.messages" :labels="labels.list">
        <ChatMessage
          v-for="entry in state.entries" :key="entry.id"
          :author="entry.from === 'user' ? texts.you : texts.assistant" :side="entry.from === 'user' ? 'end' : 'start'"
          :time="formatTime(locale, entry.date)" :date-time="entry.date"
          :status="entry.from === 'user' || entry.status !== 'sent' ? entry.status : undefined"
          :sources="entry.sources" :labels="labels.message"
        >
          {{ entry.text }}
          <template v-if="entry.status === 'failed'" #actions>
            <Button size="sm" variant="light" @click="andFocus(() => chat.retry(entry.id))">{{ texts.retry }}</Button>
          </template>
        </ChatMessage>
      </ChatMessageList>
      <component :is="`h${nextLevel(headingLevel)}`" class="screen-heading">{{ texts.prompts }}</component>
      <div class="screen-row">
        <Button v-for="prompt in state.prompts" :key="prompt" size="sm" variant="flat" @click="chat.send(prompt)">{{ prompt }}</Button>
      </div>
      <form class="screen-row screen-row-end" novalidate @submit.prevent="andFocus(() => chat.send())">
        <div class="screen-grow">
          <Input :label="texts.question" auto-complete="off" :clearable="false" :model-value="state.draft" :error-message="state.error" @update:model-value="chat.write($event ?? '')" />
        </div>
        <Button type="submit" color="primary">{{ texts.send }}</Button>
        <Button variant="light" @click="andFocus(chat.reset)">{{ texts.newChat }}</Button>
      </form>
    </div>
  </ScreenFrame>
</template>
