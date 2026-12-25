<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { MarkdownViewerController } from '@umstack/core'
import type { MarkdownViewerProps } from './code-and-text-types.js'
import '@umstack/core/css/markdown-viewer'

const props = withDefaults(defineProps<MarkdownViewerProps>(), {
  openLinksInNewTab: undefined,
  allowImages: undefined,
  allowMailto: undefined,
  allowTel: undefined,
})
const root = ref<HTMLElement>()
let controller: MarkdownViewerController | undefined

onMounted(() => {
  controller = new MarkdownViewerController(root.value!, () => ({ ...props }))
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <article ref="root" class="markdown-viewer" :aria-label="label"></article>
</template>
