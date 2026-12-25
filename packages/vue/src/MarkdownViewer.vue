<script setup lang="ts">
import { MarkdownViewerController, markdownViewerView } from '@umstack/core'
import type { MarkdownViewerOptions } from '@umstack/core'
import type { MarkdownViewerProps } from './code-and-text-types.js'
import { useView, ViewContent } from './use-view.js'
import '@umstack/core/css/markdown-viewer'

const props = withDefaults(defineProps<MarkdownViewerProps>(), {
  openLinksInNewTab: undefined,
  allowImages: undefined,
  allowMailto: undefined,
  allowTel: undefined,
})
const { view, setRoot } = useView<MarkdownViewerProps, MarkdownViewerOptions>(props, {}, markdownViewerView, MarkdownViewerController)
</script>

<template>
  <article :ref="setRoot" class="markdown-viewer" :aria-label="label" v-bind="view.attributes"><ViewContent :nodes="view.children" /></article>
</template>
