<script setup lang="ts">
import { JsonViewerController } from '@umstack/core'
import type { JsonViewerOptions } from '@umstack/core'
import type { JsonViewerProps } from './code-and-text-types.js'
import { useView, ViewRoot } from './use-view.js'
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
const view = useView<JsonViewerProps, JsonViewerOptions>(props, {
  onExpandedPathsChange(paths) {
    emit('update:expandedPaths', paths)
    emit('expandedPathsChange', paths)
  },
  onCopy(json) { emit('copy', json) },
}, JsonViewerController)
</script>

<template>
  <ViewRoot :binding="view" class="json-viewer" :aria-label="label" />
</template>
