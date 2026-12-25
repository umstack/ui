<script setup lang="ts">
import '@umstack/core/css/accordion'
import { inject, type ComputedRef } from 'vue'

withDefaults(defineProps<{
  title: string
  subtitle?: string
  disabled?: boolean
  defaultOpen?: boolean
}>(), {})

const groupName = inject<ComputedRef<string | undefined> | undefined>('um-accordion-group', undefined)
</script>

<template>
  <details
    class="accordion-item"
    :name="groupName"
    :data-disabled="disabled ? 'true' : undefined"
    :open="defaultOpen || undefined"
  >
    <summary
      class="accordion-trigger"
      :aria-disabled="disabled || undefined"
      :tabindex="disabled ? -1 : undefined"
      @click="disabled && $event.preventDefault()"
    >
      <h2 class="accordion-heading">
        <span class="accordion-title-wrapper">
          <span class="accordion-title">{{ title }}</span>
          <span v-if="subtitle" class="accordion-subtitle">{{ subtitle }}</span>
        </span>
      </h2>
      <span class="accordion-trigger-icon" aria-hidden="true">
        <svg class="um-mirror-rtl"
          aria-hidden="true"
          fill="none"
          height="1em"
          viewBox="0 0 24 24"
          width="1em"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="1.5"
        >
          <path d="M15.5 19l-7-7 7-7" />
        </svg>
      </span>
    </summary>
    <div class="accordion-content">
      <slot />
    </div>
  </details>
</template>
