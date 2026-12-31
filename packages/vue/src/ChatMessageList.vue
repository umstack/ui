<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, onUpdated, ref, watch } from 'vue'
import { ChatMessageListController, chatLatestIcon, chatMessageListLabels } from '@umstack/core'
import type { ChatMessageListProps } from './chat-message-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/chat-message'

const props = defineProps<ChatMessageListProps>()
const emit = defineEmits<{ loadOlder: [] }>()
/** ChatMessage components with stable keys, oldest first. */
defineSlots<{ default?: () => unknown }>()
const root = ref<HTMLElement>()
const i18n = useI18n()
const names = computed(() => chatMessageListLabels(props.labels, props.i18n ?? i18n.value))
let controller: ChatMessageListController | undefined

onMounted(() => {
  controller = new ChatMessageListController(root.value!, () => ({ ...props, i18n: props.i18n ?? i18n.value, onLoadOlder: () => emit('loadOlder') }))
  controller.connect()
})
watch(() => ({ ...props, i18n: props.i18n ?? i18n.value }), () => controller?.sync(), { flush: 'post' })
onUpdated(() => controller?.sync())
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="chat-message-list" :aria-label="label">
    <div class="chat-message-list-viewport" role="group" :aria-label="names.messages" tabindex="0">
      <button type="button" class="chat-message-list-older" :hidden="!hasOlder" :aria-disabled="loadingOlder ? 'true' : undefined">
        {{ loadingOlder ? names.loadingOlder : names.loadOlder }}
      </button>
      <div class="chat-message-list-items"><slot /></div>
    </div>
    <button type="button" class="chat-message-list-latest" hidden>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path :d="chatLatestIcon" /></svg>
      <span></span>
    </button>
    <div class="chat-message-list-status" aria-live="polite"></div>
  </section>
</template>
