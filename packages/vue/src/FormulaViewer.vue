<script setup lang="ts">
import { FormulaViewerController, formulaViewerView } from '@umstack/core'
import type { FormulaViewerOptions } from '@umstack/core'
import type { FormulaViewerProps } from './code-and-text-types.js'
import { useView, ViewContent } from './use-view.js'
import '@umstack/core/css/formula-viewer'

const props = withDefaults(defineProps<FormulaViewerProps>(), {
  showCopyButton: undefined,
  showSourceToggle: undefined,
})
const emit = defineEmits<{ copy: [formula: string] }>()
const { view, setRoot } = useView<FormulaViewerProps, FormulaViewerOptions>(props, {
  onCopy(formula) { emit('copy', formula) },
}, formulaViewerView, FormulaViewerController)
</script>

<template>
  <span :ref="setRoot" class="formula-viewer" v-bind="view.attributes"><ViewContent :nodes="view.children" /></span>
</template>
