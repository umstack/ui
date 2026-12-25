<script setup lang="ts">
import { JsonViewerController, jsonViewerView } from '@umstack/core'
import type { JsonViewerOptions } from '@umstack/core'
import type { JsonViewerProps } from './code-and-text-types.js'
import { useView, ViewContent } from './use-view.js'
import '@umstack/core/css/json-viewer'

const props = withDefaults(defineProps<JsonViewerProps>(), {
  searchable: undefined,
  copyable: undefined,
  sortKeys: undefined,
})
const emit = defineEmits<{
  'update:expandedPaths': [paths: string[]]
  expandedPathsChange: [paths: string[]]
  copy: [json: string]
}>()
const { view, setRoot } = useView<JsonViewerProps, JsonViewerOptions>(props, {
  onExpandedPathsChange(paths) {
    emit('update:expandedPaths', paths)
    emit('expandedPathsChange', paths)
  },
  onCopy(json) { emit('copy', json) },
}, jsonViewerView, JsonViewerController)
</script>

<template>
  <section :ref="setRoot" class="json-viewer" :aria-label="label" v-bind="view.attributes"><ViewContent :nodes="view.children" /></section>
</template>
