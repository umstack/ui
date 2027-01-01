<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { BarcodeScannerState, connectBarcodeScanner, syncBarcodeScanner } from '@umstack/core'
import type { BarcodeScanResult } from '@umstack/core'
import type { BarcodeScannerProps } from './media-fields-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/barcode-scanner'

const props = withDefaults(defineProps<BarcodeScannerProps>(), { variant: 'flat' })
const emit = defineEmits<{
  'update:value': [value: string]
  valueChange: [value: string]
  scan: [result: BarcodeScanResult]
}>()

const id = `${useId()}-barcode-scanner`
const rootRef = ref<HTMLDivElement | null>(null)
const version = ref(0)
const i18n = useI18n()
const state = new BarcodeScannerState(id, { ...props, i18n: props.i18n ?? i18n.value })

const view = computed(() => {
  version.value
  state.sync({ ...props, i18n: props.i18n ?? i18n.value })
  return state.view
})

let disconnect = () => {}
const applyView = () => { if (rootRef.value) syncBarcodeScanner(rootRef.value, view.value, state.stream) }

onMounted(() => {
  applyView()
  disconnect = connectBarcodeScanner(rootRef.value!, state, {
    onValueChange: value => {
      emit('update:value', value)
      emit('valueChange', value)
    },
    onScan: result => emit('scan', result),
    render: () => { version.value++ },
  })
})
onUpdated(applyView)
onUnmounted(() => disconnect())
</script>

<template>
  <div
    ref="rootRef"
    class="barcode-scanner"
    role="group"
    :aria-label="view.groupLabel"
    :aria-labelledby="view.groupLabelledby"
    :data-variant="variant"
    :data-radius="radius"
    :data-scanning="view.scanning ? 'true' : undefined"
    :data-disabled="disabled ? 'true' : undefined"
    :data-readonly="readOnly ? 'true' : undefined"
    :data-required="required ? 'true' : undefined"
    :data-invalid="view.error ? 'true' : undefined"
  >
    <label v-if="label" :id="`${id}-label`" :for="`${id}-input`" class="barcode-scanner-label">{{ label }}</label>
    <div class="barcode-scanner-row">
      <input
        :id="`${id}-input`"
        type="text"
        class="barcode-scanner-input"
        :name="name"
        autocomplete="off"
        spellcheck="false"
        :placeholder="view.placeholder"
        :pattern="view.pattern"
        :value="view.value"
        :disabled="disabled"
        :readonly="readOnly"
        :required="view.behavior === 'native' && view.inputRequired"
        :aria-required="view.behavior === 'aria' && view.inputRequired ? 'true' : undefined"
        :aria-label="label ? undefined : view.labels.inputLabel"
        :aria-describedby="view.describedBy"
        :aria-invalid="view.error ? 'true' : undefined"
      />
      <div class="barcode-scanner-actions">
        <button type="button" class="barcode-scanner-button" data-action="scan" :hidden="view.scanning || view.busy || !view.canScan" :disabled="view.locked">
          {{ view.labels.startScan }}
        </button>
        <button type="button" class="barcode-scanner-button" data-action="stop" :hidden="!view.scanning && !view.busy" :disabled="view.locked">
          {{ view.labels.stopScan }}
        </button>
        <button type="button" class="barcode-scanner-button" data-action="image" :hidden="!view.canScan" :disabled="view.locked">
          {{ view.labels.scanFromImage }}
        </button>
        <button type="button" class="barcode-scanner-button" data-action="clear" :disabled="view.locked" :aria-disabled="view.canClear ? undefined : 'true'">
          {{ view.labels.clear }}
        </button>
      </div>
    </div>
    <div class="barcode-scanner-viewport" :hidden="!view.scanning">
      <video class="barcode-scanner-video" playsinline muted autoplay :aria-label="view.labels.livePreviewLabel" />
      <div class="barcode-scanner-reticle" aria-hidden="true" />
    </div>
    <input type="file" class="barcode-scanner-file" accept="image/*" tabindex="-1" aria-hidden="true" :disabled="disabled" />
    <p :id="`${id}-hint`" class="barcode-scanner-hint" :hidden="!view.hint">{{ view.hint }}</p>
    <p :id="`${id}-device-error`" class="barcode-scanner-device-error" role="alert" :hidden="!view.deviceError">{{ view.deviceError }}</p>
    <p v-if="description" :id="`${id}-description`" class="barcode-scanner-description">{{ description }}</p>
    <p :id="`${id}-error`" class="barcode-scanner-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
    <p class="barcode-scanner-status" role="status">{{ view.status }}</p>
  </div>
</template>
