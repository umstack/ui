<script setup lang="ts">
import { clickOnActivationKey } from '@umstack/core'
import '@umstack/core/css/menu'
import { computed, ref, useId } from 'vue'
import { useCollectionItem } from './collection.js'

const props = defineProps<{
  value?: string
  textValue?: string
  active?: boolean
  selected?: boolean
  disabled?: boolean
  danger?: boolean
  shortcut?: string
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
    class="menu-item"
    role="menuitem"
    data-collection-item=""
    :data-key="itemKey"
    :data-text-value="textValue"
    :data-item-disabled="disabled ? '' : undefined"
    :data-selected-prop="String(Boolean(selected))"
    :aria-disabled="disabled || undefined"
    :tabindex="disabled ? -1 : 0"
    :data-active="active ? 'true' : undefined"
    :data-selected="selected ? 'true' : undefined"
    :data-disabled="disabled ? 'true' : undefined"
    :data-danger="danger ? 'true' : undefined"
    @click="handleClick"
    @keydown="handleKeydown"
  >
    <span v-if="$slots.icon" class="menu-item-icon" aria-hidden="true"><slot name="icon" /></span>
    <span class="menu-item-content">
      <slot />
      <span v-if="$slots.description" class="menu-item-description"><slot name="description" /></span>
    </span>
    <span v-if="shortcut" class="menu-item-shortcut">{{ shortcut }}</span>
  </div>
</template>
