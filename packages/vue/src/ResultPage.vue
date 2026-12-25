<script setup lang="ts">
import { computed, useId, useSlots } from 'vue'
import { resolveResultPage } from '@umstack/core'
import type { ResultPageProps } from './small-display-types.js'
import '@umstack/core/css/result-page'

const props = defineProps<ResultPageProps>()
const slots = useSlots()
const id = useId()
const view = computed(() => resolveResultPage(props))
const headingTag = computed(() => `h${view.value.headingLevel}`)
const hasActions = computed(() => Boolean(slots.actions || slots.default))
</script>

<template>
  <section
    class="result-page"
    :data-status="view.status"
    :data-tone="view.tone"
    :data-size="view.size"
    :data-variant="view.variant"
    :data-disable-animation="disableAnimation ? '' : undefined"
    :role="view.role"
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
      <component :is="headingTag" :id="`${id}-title`" class="result-page-title">{{ view.title }}</component>
      <p v-if="view.description" :id="`${id}-description`" class="result-page-description">{{ view.description }}</p>
      <p v-if="view.details" class="result-page-details">{{ view.details }}</p>
    </div>
    <div v-if="hasActions" class="result-page-actions">
      <slot name="actions" />
      <slot />
    </div>
  </section>
</template>
