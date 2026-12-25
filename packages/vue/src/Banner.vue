<script setup lang="ts">
import { ref } from 'vue'
import { xIcon } from '@umstack/core'
import type { BannerProps } from './layout-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/banner'

const i18n = useI18n()

const props = defineProps<BannerProps>()
const slots = defineSlots<{
  default?: () => unknown
  actions?: () => unknown
}>()

const dismissed = ref(false)

function dismiss() {
  if (dismissed.value) return
  dismissed.value = true
  props.onDismiss?.()
}
</script>

<template>
  <div
    v-if="!dismissed"
    class="banner"
    role="region"
    :aria-label="label || i18n.t('banner.region', 'Announcement')"
    :data-color="color"
    :data-dismissible="dismissible ? '' : undefined"
  >
    <div class="banner-content"><slot /></div>
    <div v-if="slots.actions" class="banner-actions"><slot name="actions" /></div>
    <button
      v-if="dismissible"
      type="button"
      class="banner-close"
      :aria-label="closeLabel || i18n.t('banner.dismiss', 'Dismiss')"
      @click="dismiss"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path :d="xIcon" />
      </svg>
    </button>
  </div>
</template>
