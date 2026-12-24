<script setup lang="ts">
import type { CarouselSlideProps } from './carousel-types.js'
import '@umstack/core/css/carousel'

defineProps<CarouselSlideProps>()
defineSlots<{ default?: () => unknown }>()
</script>

<template>
  <div class="carousel-slide" role="group" :data-label="label" :data-thumbnail="thumbnail"><slot /></div>
</template>
