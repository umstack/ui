<script setup lang="ts">
import { MarkdownViewerController } from '@umstack/core'
import type { MarkdownViewerOptions } from '@umstack/core'
import type { MarkdownViewerProps } from './code-and-text-types.js'
import { useView, ViewRoot } from './use-view.js'
import '@umstack/core/css/markdown-viewer'

const props = withDefaults(defineProps<MarkdownViewerProps>(), {
  openLinksInNewTab: undefined,
  allowImages: undefined,
  allowMailto: undefined,
  allowTel: undefined,
})
const view = useView<MarkdownViewerProps, MarkdownViewerOptions>(props, {}, MarkdownViewerController)
</script>

<template>
  <ViewRoot :binding="view" tag="article" class="markdown-viewer" :aria-label="label" />
</template>
