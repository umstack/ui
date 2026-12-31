<script setup lang="ts">
import { reactive, toRef, toRefs } from 'vue'
import { RichSelectController } from '@umstack/core'
import type { RichSelectOptions } from '@umstack/core'
import type { RichSelectProps } from './rich-select-types.js'
import { useView, ViewRoot } from './use-view.js'
import '@umstack/core/css/rich-select'

const props = withDefaults(defineProps<RichSelectProps>(), { fullWidth: undefined })
const emit = defineEmits<{
  'update:selectedKeys': [keys: string[]]
  selectionChange: [keys: string[]]
  openChange: [open: boolean]
}>()
// Vue knows these props by their camel-case names only.
const options = reactive({
  ...toRefs(props), 'aria-label': toRef(props, 'ariaLabel'), 'aria-labelledby': toRef(props, 'ariaLabelledby'), 'aria-describedby': toRef(props, 'ariaDescribedby'),
}) as RichSelectOptions
const content = useView<RichSelectOptions, RichSelectOptions>(options, {
  onSelectionChange(keys) { emit('update:selectedKeys', keys); emit('selectionChange', keys) },
  onOpenChange(open) { emit('openChange', open) },
}, RichSelectController)
</script>

<template>
  <ViewRoot :binding="content" tag="div" class="catalog-picker rich-select" />
</template>
