<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ReactionBarController, type ReactionItem, type ReactionOption } from '@umstack/core'
import type { ReactionBarProps } from './small-display-types.js'
import '@umstack/core/css/reaction-bar'

const props = withDefaults(defineProps<ReactionBarProps>(), {
  allowAdd: undefined,
})
const emit = defineEmits<{
  toggle: [item: ReactionItem, reactions: ReactionItem[]]
  add: [option: ReactionOption, reactions: ReactionItem[]]
  'update:reactions': [reactions: ReactionItem[]]
  reactionsChange: [reactions: ReactionItem[]]
}>()

const root = ref<HTMLDivElement>()
let controller: ReactionBarController | undefined

onMounted(() => {
  controller = new ReactionBarController(root.value!, () => ({
    ...props,
    onToggle: (item, next) => emit('toggle', item, next),
    onAdd: (option, next) => emit('add', option, next),
    onReactionsChange: next => {
      emit('update:reactions', next)
      emit('reactionsChange', next)
    },
  }))
  controller.connect()
})

watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <div ref="root" class="reaction-bar" role="group" :aria-label="labels?.groupLabel ?? 'Reactions'" />
</template>
