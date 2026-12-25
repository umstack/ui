<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { SettingsListController } from '@umstack/core'
import type { SettingsListProps } from './small-display-types.js'
import '@umstack/core/css/settings-list'

const props = withDefaults(defineProps<SettingsListProps>(), {
  divided: true,
})
const emit = defineEmits<{
  itemChange: [id: string, checked: boolean, values: Record<string, boolean>]
  'update:values': [values: Record<string, boolean>]
  valuesChange: [values: Record<string, boolean>]
}>()

const root = ref<HTMLElement>()
let controller: SettingsListController | undefined

onMounted(() => {
  controller = new SettingsListController(root.value!, () => ({
    ...props,
    onItemChange: (id, checked, values) => emit('itemChange', id, checked, values),
    onValuesChange: values => {
      emit('update:values', values)
      emit('valuesChange', values)
    },
  }))
  controller.connect()
})

watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="settings-list" :aria-label="ariaLabel" />
</template>
