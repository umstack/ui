<script setup lang="ts">
import '@umstack/core/css/listbox'
import { useId } from 'vue'

defineProps<{
  title?: string
}>()

const titleId = useId()
</script>

<template>
  <div class="listbox-section" role="group" :aria-labelledby="title ? titleId : undefined">
    <div v-if="title" :id="titleId" class="listbox-section-title">{{ title }}</div>
    <slot />
  </div>
</template>
