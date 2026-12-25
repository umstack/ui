<script setup lang="ts">
import type { ChartMark } from '@umstack/core'

defineProps<{ marks: ChartMark[] }>()
</script>
<template>
  <path
    v-for="mark in marks"
    :key="mark.key"
    class="chart-mark"
    :data-kind="mark.kind"
    :data-color="mark.color"
    :data-level="mark.level"
    :d="mark.d"
    :fill="mark.fill"
  />
</template>
