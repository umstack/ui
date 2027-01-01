<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { RelativeTimeController, initialRelativeTime, type RelativeTimeSnapshot } from '@umstack/core'
import type { RelativeTimeProps } from './small-display-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/relative-time'

const props = withDefaults(defineProps<RelativeTimeProps>(), {
  live: true,
})
const tipId = useId()
const dismissed = ref(false)
const i18n = useI18n()
const options = () => ({ ...props, i18n: props.i18n ?? i18n.value })
const snapshot = ref<RelativeTimeSnapshot>(initialRelativeTime(props.value, options()))
let controller: RelativeTimeController | undefined

const showTooltip = computed(() => !props.disableTooltip && snapshot.value.valid)

onMounted(() => {
  controller = new RelativeTimeController({
    getOptions: options,
    onUpdate: next => { snapshot.value = next },
  })
  controller.connect()
})

watch(options, () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())

function onKeyDown(event: KeyboardEvent) {
  if (event.key === 'Escape') dismissed.value = true
}
</script>

<template>
  <span
    class="relative-time-wrapper"
    :data-dismissed="dismissed ? '' : undefined"
    @mouseleave="dismissed = false"
  >
    <time
      class="relative-time"
      :tabindex="showTooltip ? 0 : undefined"
      :datetime="snapshot.iso || undefined"
      :title="disableTooltip && snapshot.valid ? snapshot.exact : undefined"
      :aria-describedby="showTooltip ? tipId : undefined"
      :data-invalid="snapshot.valid ? undefined : ''"
      @keydown="onKeyDown"
      @blur="dismissed = false"
    >{{ snapshot.relative }}</time>
    <span v-if="showTooltip" :id="tipId" role="tooltip" class="relative-time-tooltip">{{ snapshot.exact }}</span>
  </span>
</template>
