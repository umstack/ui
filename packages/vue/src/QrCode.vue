<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { QrCodeController, qrCodeStyle, qrCodeView } from '@umstack/core'
import type { QrCodeProps } from './qr-code-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/qr-code'

const props = withDefaults(defineProps<QrCodeProps>(), {
  showDownload: undefined,
})
const emit = defineEmits<{ download: [svg: string] }>()
const contextI18n = useI18n()
const options = computed(() => ({ ...props, i18n: props.i18n ?? contextI18n.value }))
const view = computed(() => qrCodeView(options.value))
// `v-once`: the first render only, also on the server. After that the controller owns everything inside the root.
const initial = view.value
const root = ref<HTMLElement>()
let controller: QrCodeController | undefined

onMounted(() => {
  controller = new QrCodeController(root.value!, () => ({
    ...options.value,
    onDownload(svg) { emit('download', svg) },
  }))
  controller.connect()
})
watch(options, () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <figure
    ref="root"
    class="qr-code"
    :style="qrCodeStyle(props)"
    :data-status="view.status"
    :data-level="view.level"
    :data-version="view.version"
  >
    <div v-once class="qr-code-frame">
      <svg
        v-if="view.path"
        class="qr-code-svg"
        role="img"
        :aria-label="view.label"
        :width="view.size"
        :height="view.size"
        :viewBox="`0 0 ${view.modules} ${view.modules}`"
        shape-rendering="crispEdges"
      >
        <rect class="qr-code-bg" :width="view.modules" :height="view.modules" />
        <path class="qr-code-modules" :d="view.path" />
      </svg>
      <p v-else class="qr-code-message">{{ view.message }}</p>
    </div>
    <figcaption v-if="initial.caption" class="qr-code-caption">{{ initial.caption }}</figcaption>
  </figure>
</template>
