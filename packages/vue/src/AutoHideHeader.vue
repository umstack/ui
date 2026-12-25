<script setup lang="ts">
import '@umstack/core/css/auto-hide-header'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { AutoHideHeaderController, type AutoHideScrollTarget } from '@umstack/core'

export interface AutoHideHeaderProps {
  threshold?: number
  delta?: number
  scrollTarget?: AutoHideScrollTarget
  disabled?: boolean
  bordered?: boolean
  blurred?: boolean
}

const props = defineProps<AutoHideHeaderProps>()
const emit = defineEmits<{
  hiddenChange: [hidden: boolean]
}>()

const headerRef = ref<HTMLElement | null>(null)
let controller: AutoHideHeaderController | undefined

onMounted(() => {
  if (!headerRef.value) return
  controller = new AutoHideHeaderController(() => ({
    threshold: props.threshold,
    delta: props.delta,
    scrollTarget: props.scrollTarget,
    disabled: props.disabled,
    bordered: props.bordered,
    blurred: props.blurred,
    onHiddenChange: hidden => emit('hiddenChange', hidden),
  }))
  controller.connect(headerRef.value)
})

onBeforeUnmount(() => {
  controller?.disconnect()
  controller = undefined
})

watch(() => [props.threshold, props.delta, props.scrollTarget, props.disabled], () => {
  controller?.sync()
})
</script>

<template>
  <header
    ref="headerRef"
    class="auto-hide-header"
    :data-bordered="bordered ? '' : undefined"
    :data-blurred="blurred ? '' : undefined"
  >
    <slot />
  </header>
</template>
