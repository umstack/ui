<script setup lang="ts">
import '@umstack/core/css/listbox'
import type { Orientation, SelectionMode } from '@umstack/core/types'
import { ref } from 'vue'
import { useCollection } from './collection.js'

const props = withDefaults(defineProps<{
  label?: string
  selectionMode?: SelectionMode | 'none'
  selectedKeys?: Iterable<string>
  defaultSelectedKeys?: Iterable<string>
  disabledKeys?: Iterable<string>
  disabled?: boolean
  disallowEmptySelection?: boolean
  orientation?: Orientation
  loop?: boolean
}>(), {
  loop: undefined,
})

const emit = defineEmits<{
  'update:selectedKeys': [keys: string[]]
  selectionChange: [keys: string[]]
  action: [key: string]
}>()

const rootRef = ref<HTMLDivElement | null>(null)
const { focus, onClick, onKeydown, onFocusin, onFocusout } = useCollection('listbox', rootRef, () => ({
  selectionMode: props.selectionMode,
  selectedKeys: props.selectedKeys === undefined ? undefined : [...props.selectedKeys],
  defaultSelectedKeys: props.defaultSelectedKeys === undefined ? undefined : [...props.defaultSelectedKeys],
  disabledKeys: props.disabledKeys === undefined ? undefined : [...props.disabledKeys],
  disabled: props.disabled,
  disallowEmptySelection: props.disallowEmptySelection,
  orientation: props.orientation,
  loop: props.loop,
  onSelectionChange: (keys) => {
    emit('update:selectedKeys', keys)
    emit('selectionChange', keys)
  },
  onAction: (key) => {
    emit('action', key)
  },
}))

defineExpose({ focus })
</script>

<template>
  <div
    ref="rootRef"
    class="listbox"
    role="listbox"
    data-collection="listbox"
    :aria-label="($attrs['aria-label'] as string | undefined) ?? label"
    :aria-multiselectable="selectionMode === 'multiple' || undefined"
    @click="onClick"
    @keydown="onKeydown"
    @focusin="onFocusin"
    @focusout="onFocusout"
  >
    <slot />
  </div>
</template>
