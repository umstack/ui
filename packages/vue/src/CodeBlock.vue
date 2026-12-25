<script setup lang="ts">
import { CodeBlockController, codeBlockView } from '@umstack/core'
import type { CodeBlockOptions } from '@umstack/core'
import type { CodeBlockProps } from './code-and-text-types.js'
import { useView, ViewContent } from './use-view.js'
import '@umstack/core/css/code-block'

const props = withDefaults(defineProps<CodeBlockProps>(), {
  showLineNumbers: undefined,
  wrapLines: undefined,
  hideCopyButton: undefined,
})
const emit = defineEmits<{ copy: [code: string] }>()
const { view, setRoot } = useView<CodeBlockProps, CodeBlockOptions>(props, {
  onCopy(code) { emit('copy', code) },
}, codeBlockView, CodeBlockController)
</script>

<template>
  <section :ref="setRoot" class="code-block" :aria-label="label" v-bind="view.attributes"><ViewContent :nodes="view.children" /></section>
</template>
