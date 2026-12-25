<script setup lang="ts">
import {
  ref,
  onMounted,
  onBeforeUnmount,
  watchEffect,
} from 'vue'
import { cls, bindStepper } from '@umstack/core'
import type { StepperOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/stepper'
defineOptions({ inheritAttrs: false })
type Props = StepperOptions & { class?: string }
const p = defineProps<Props>()
defineSlots<{ default?: () => unknown }>()
const root = ref<HTMLElement>()
const i18n = useI18n()
let binding: ReturnType<typeof bindStepper> | undefined
onMounted(() => {
  binding = bindStepper(root.value!, () => ({ ...p, i18n: p.i18n ?? i18n.value }))
})
watchEffect(() => {
  p.activeStep
  p.disabled
  p.error
  p.orientation
  p.i18n
  i18n.value
  binding?.sync()
})
onBeforeUnmount(() => binding?.dispose())
</script>
<template>
  <nav
    ref="root"
    :class="cls('stepper', p.class)"
    :aria-label="p.label ?? i18n.t('stepper.label', 'Progress')"
    :data-orientation="p.orientation"
    :data-disabled="p.disabled || undefined"
    :data-disable-animation="p.disableAnimation ? '' : undefined"
  >
    <ol class="stepper-list">
      <slot />
    </ol>
  </nav>
</template>
