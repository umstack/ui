<script setup lang="ts">
import '@umstack/core/css/navbar'

withDefaults(defineProps<{
  isOpen?: boolean
}>(), {})
</script>

<template>
  <div
    class="navbar-menu"
    role="menu"
    :hidden="!isOpen"
    :data-open="isOpen ? 'true' : undefined"
  >
    <slot />
  </div>
</template>
