<script setup lang="ts">
import { CodeBlockController } from '@umstack/core'
import type { CodeBlockOptions } from '@umstack/core'
import type { CodeBlockProps } from './code-and-text-types.js'
import { useView, ViewRoot } from './use-view.js'
import '@umstack/core/css/code-block'

const props = withDefaults(defineProps<CodeBlockProps>(), {
  showLineNumbers: undefined,
  wrapLines: undefined,
  hideCopyButton: undefined,
})
const emit = defineEmits<{ copy: [code: string] }>()
const view = useView<CodeBlockProps, CodeBlockOptions>(props, {
  onCopy(code) { emit('copy', code) },
}, CodeBlockController)
</script>

<template>
  <ViewRoot :binding="view" class="code-block" :aria-label="label" />
</template>
