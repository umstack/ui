<script setup lang="ts">
import { clickOnActivationKey } from '@umstack/core'
import '@umstack/core/css/listbox'
import { computed, ref, useId } from 'vue'
import { useCollectionItem } from './collection.js'

const props = defineProps<{
  value?: string
  textValue?: string
  selected?: boolean
  active?: boolean
  disabled?: boolean
}>()

const emit = defineEmits<{
  click: [e: MouseEvent]
  action: [key: string]
}>()

const fallbackKey = useId()
const itemKey = computed(() => props.value ?? fallbackKey)
const itemRef = ref<HTMLDivElement | null>(null)
const ctx = useCollectionItem(itemRef, key => emit('action', key))

function handleClick(event: MouseEvent) {
  if (props.disabled) return
  if (ctx?.isDisabled(itemKey.value)) return
  emit('click', event)
}

function handleKeydown(event: KeyboardEvent) {
  if (ctx || props.disabled) return
  clickOnActivationKey(event)
}
</script>

<template>
  <div
    ref="itemRef"
    class="listbox-item"
    role="option"
    data-collection-item=""
    :data-key="itemKey"
    :data-text-value="textValue"
    :data-item-disabled="disabled ? '' : undefined"
    :data-selected-prop="String(Boolean(selected))"
    :aria-selected="selected || undefined"
    :aria-disabled="disabled || undefined"
    :data-selected="selected ? 'true' : undefined"
    :data-active="active ? 'true' : undefined"
    :data-disabled="disabled ? 'true' : undefined"
    :tabindex="disabled ? -1 : 0"
    @click="handleClick"
    @keydown="handleKeydown"
  >
    <span v-if="$slots.startContent" class="listbox-item-start"><slot name="startContent" /></span>
    <span class="listbox-item-content">
      <slot />
      <span v-if="$slots.description" class="listbox-item-description"><slot name="description" /></span>
    </span>
    <span v-if="$slots.endContent" class="listbox-item-end"><slot name="endContent" /></span>
  </div>
</template>
