<script setup lang="ts">
import '@umstack/core/css/menu'
import { useId } from 'vue'

defineProps<{
  title?: string
}>()

const titleId = useId()
</script>

<template>
  <div class="menu-section" role="group" :aria-labelledby="title ? titleId : undefined">
    <div v-if="title" :id="titleId" class="menu-section-title">{{ title }}</div>
    <slot />
  </div>
</template>
