<script setup lang="ts">
import { SplitterController } from '@umstack/core'
import type { SplitterOptions } from '@umstack/core'
import type { SplitterProps } from './splitter-types.js'
import { useView, ViewRoot } from './use-view.js'
import '@umstack/core/css/splitter'

const props = defineProps<SplitterProps>()
const emit = defineEmits<{
  'update:size': [size: number]
  sizeChange: [size: number]
  sizeCommit: [size: number]
}>()
const content = useView<SplitterProps, SplitterOptions>(props, {
  onSizeChange(size) { emit('update:size', size); emit('sizeChange', size) },
  onSizeCommit(size) { emit('sizeCommit', size) },
}, SplitterController)
</script>

<template>
  <ViewRoot :binding="content" tag="div" class="splitter">
    <div class="splitter-panel splitter-start"><slot name="start" /></div>
    <div class="splitter-handle"></div>
    <div class="splitter-panel splitter-end"><slot name="end" /></div>
  </ViewRoot>
</template>
