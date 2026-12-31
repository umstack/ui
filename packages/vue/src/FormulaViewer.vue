<script setup lang="ts">
import { FormulaViewerController } from '@umstack/core'
import type { FormulaViewerOptions } from '@umstack/core'
import type { FormulaViewerProps } from './code-and-text-types.js'
import { useView, ViewRoot } from './use-view.js'
import '@umstack/core/css/formula-viewer'

const props = withDefaults(defineProps<FormulaViewerProps>(), {
  showCopyButton: undefined,
  showSourceToggle: undefined,
})
const emit = defineEmits<{ copy: [formula: string] }>()
const view = useView<FormulaViewerProps, FormulaViewerOptions>(props, {
  onCopy(formula) { emit('copy', formula) },
}, FormulaViewerController)
</script>

<template>
  <ViewRoot :binding="view" tag="span" class="formula-viewer" />
</template>
