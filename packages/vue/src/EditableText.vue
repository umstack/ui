<script setup lang="ts">
import { reactive, toRef, toRefs } from 'vue'
import { EditableTextController } from '@umstack/core'
import type { EditableTextOptions } from '@umstack/core'
import type { EditableTextProps } from './editable-text-types.js'
import { useView, ViewRoot } from './use-view.js'
import '@umstack/core/css/editable-text'

const props = withDefaults(defineProps<EditableTextProps>(), { editing: undefined })
const emit = defineEmits<{
  'update:value': [value: string]
  'update:editing': [editing: boolean]
  valueChange: [value: string]
  editingChange: [editing: boolean]
}>()
// Vue knows these props by their camel-case names only.
const options = reactive({
  ...toRefs(props), 'aria-label': toRef(props, 'ariaLabel'), 'aria-labelledby': toRef(props, 'ariaLabelledby'), 'aria-describedby': toRef(props, 'ariaDescribedby'),
}) as EditableTextOptions
const content = useView<EditableTextOptions, EditableTextOptions>(options, {
  onValueChange(value) { emit('update:value', value); emit('valueChange', value) },
  onEditingChange(editing) { emit('update:editing', editing); emit('editingChange', editing) },
}, EditableTextController)
</script>

<template>
  <ViewRoot :binding="content" tag="span" class="editable-text" />
</template>
