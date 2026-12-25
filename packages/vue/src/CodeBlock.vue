<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { CodeBlockController } from '@umstack/core'
import type { CodeBlockProps } from './code-and-text-types.js'
import '@umstack/core/css/code-block'

const props = withDefaults(defineProps<CodeBlockProps>(), {
  showLineNumbers: undefined,
  wrapLines: undefined,
  hideCopyButton: undefined,
})
const emit = defineEmits<{ copy: [code: string] }>()
const root = ref<HTMLElement>()
let controller: CodeBlockController | undefined

onMounted(() => {
  controller = new CodeBlockController(root.value!, () => ({
    ...props,
    onCopy(code) { emit('copy', code) },
  }))
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="code-block" :aria-label="label"></section>
</template>
