<script setup lang="ts">
import '@umstack/core/css/tabs'
import type { TabsVariant, SemanticColor, Size, Radius } from '@umstack/core/types'
import { computed, provide, useId } from 'vue'
import { tabsBaseIdKey } from './tabs-context.js'

const props = withDefaults(defineProps<{
  id?: string
  variant?: TabsVariant
  color?: SemanticColor
  size?: Size
  radius?: Radius
  fullWidth?: boolean
}>(), {})

const generatedId = useId()
const baseId = computed(() => props.id ?? `tabs-${generatedId}`)
provide(tabsBaseIdKey, baseId)
</script>

<template>
  <div
    :id="id"
    class="tabs"
    :data-variant="variant"
    :data-color="color"
    :data-size="size"
    :data-radius="radius"
    :data-full-width="fullWidth ? '' : undefined"
  >
    <slot />
  </div>
</template>
