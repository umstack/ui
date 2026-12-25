<script setup lang="ts">
import { computed } from 'vue'
import { languagePickerConfig } from '@umstack/core'
import CatalogPickerField from './CatalogPickerField.vue'
import type { LanguagePickerProps } from './pickers-types.js'
import '@umstack/core/css/language-picker'

const props = withDefaults(defineProps<LanguagePickerProps>(), {
  variant: 'flat',
  size: 'md',
  fullWidth: true,
  showNativeName: true,
  showCode: true,
})
const emit = defineEmits<{ 'update:value': [value: string]; valueChange: [value: string]; openChange: [open: boolean] }>()
const options = computed(() => ({ ...props }))
</script>

<template>
  <CatalogPickerField
    :config="languagePickerConfig"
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
