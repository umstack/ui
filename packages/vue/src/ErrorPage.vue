<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, useId, useSlots } from 'vue'
import { connectResultPage, resolveErrorPage } from '@umstack/core'
import type { ErrorPageProps } from './small-display-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/result-page'

const props = defineProps<ErrorPageProps>()
const emit = defineEmits<{ reconnect: [] }>()
const slots = useSlots()
const id = useId()
const root = ref<HTMLElement | null>(null)
let disconnect: (() => void) | undefined
const i18n = useI18n()
const view = computed(() => resolveErrorPage({ ...props, i18n: props.i18n ?? i18n.value }))
const headingTag = computed(() => `h${view.value.headingLevel}`)
const hasActions = computed(() => Boolean(slots.actions || slots.default))

onMounted(() => { disconnect = connectResultPage(root.value!, () => ({ code: props.code, focusTitle: props.focusTitle, onReconnect: () => emit('reconnect') })) })
onUnmounted(() => disconnect?.())
</script>

<template>
  <section
    ref="root"
    class="result-page"
    :data-status="view.status"
    :data-tone="view.tone"
    :data-size="view.size"
    :data-variant="view.variant"
    :aria-labelledby="`${id}-title`"
    :aria-describedby="view.description ? `${id}-description` : undefined"
  >
    <div class="result-page-icon" aria-hidden="true">
      <slot name="icon">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path v-for="d in view.iconPaths" :key="d" :d="d" />
        </svg>
      </slot>
    </div>
    <span v-if="view.code" class="result-page-code">{{ view.code }}</span>
    <div class="result-page-body">
      <component :is="headingTag" :id="`${id}-title`" class="result-page-title" :tabindex="focusTitle ? -1 : undefined">{{ view.title }}</component>
      <p v-if="view.description" :id="`${id}-description`" class="result-page-description">{{ view.description }}</p>
      <p v-if="view.details" class="result-page-details">{{ view.details }}</p>
    </div>
    <div v-if="hasActions" class="result-page-actions">
      <slot name="actions" />
      <slot />
    </div>
  </section>
</template>
