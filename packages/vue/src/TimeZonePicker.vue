<script setup lang="ts">
import { computed } from 'vue'
import { timeZonePickerConfig } from '@umstack/core'
import CatalogPickerField from './CatalogPickerField.vue'
import type { TimeZonePickerProps } from './pickers-types.js'
import '@umstack/core/css/time-zone-picker'

const props = withDefaults(defineProps<TimeZonePickerProps>(), {
  variant: 'flat',
  size: 'md',
  fullWidth: true,
  hour12: undefined,
  showCurrentTime: true,
  showOffset: true,
})
const emit = defineEmits<{ 'update:value': [value: string]; valueChange: [value: string]; openChange: [open: boolean] }>()
const options = computed(() => ({ ...props }))
</script>

<template>
  <CatalogPickerField
    :config="timeZonePickerConfig"
    :options="options"
    :variant="variant"
    :size="size"
    :radius="radius"
    :full-width="fullWidth"
    :name="name"
    @update:value="v => emit('update:value', v)"
    @value-change="v => emit('valueChange', v)"
    @open-change="o => emit('openChange', o)"
  />
</template>
