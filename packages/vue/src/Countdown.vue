<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { CountdownController, formatCountdown, type CountdownParts, type CountdownView } from '@umstack/core'
import type { CountdownProps } from './small-display-types.js'
import '@umstack/core/css/countdown'

const props = withDefaults(defineProps<CountdownProps>(), {
  variant: 'default',
  showDays: 'auto',
  showSeconds: true,
  padZero: true,
})
const emit = defineEmits<{ tick: [parts: CountdownParts]; complete: [] }>()
const view = ref<CountdownView>(formatCountdown(props))
const announcement = ref('')
let controller: CountdownController | undefined

onMounted(() => {
  controller = new CountdownController({
    getOptions: () => ({
      ...props,
      onTick: parts => emit('tick', parts),
      onComplete: () => emit('complete'),
    }),
    onUpdate: (next, announced) => {
      view.value = next
      if (announced) {
        announcement.value = props.labels?.completedAnnouncement ?? props.labels?.completed ?? 'Countdown finished'
      }
    },
  })
  controller.connect()
})

watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <div
    class="countdown"
    :data-variant="variant ?? 'default'"
    :data-size="size"
    :data-color="color"
    :data-urgent="view.urgent ? '' : undefined"
    :data-completed="view.parts.completed ? '' : undefined"
    :data-invalid="view.parts.invalid ? '' : undefined"
  >
    <time
      class="countdown-time"
      role="timer"
      :datetime="view.isoDuration || undefined"
      :aria-label="view.ariaLabel"
    >
      <span v-if="view.parts.invalid || view.parts.completed" class="countdown-status-text">{{ view.text }}</span>
      <template v-else>
        <template v-for="(segment, index) in view.segments" :key="segment.unit">
          <span v-if="index > 0 && (variant ?? 'default') === 'default'" class="countdown-separator" aria-hidden="true">:</span>
          <span class="countdown-segment" :data-unit="segment.unit">
            <span class="countdown-value">{{ segment.formatted }}</span>
            <span v-if="(variant ?? 'default') !== 'default'" class="countdown-unit">{{ segment.label }}</span>
          </span>
        </template>
      </template>
    </time>
    <span class="countdown-live" aria-live="polite" aria-atomic="true">{{ announcement }}</span>
  </div>
</template>
