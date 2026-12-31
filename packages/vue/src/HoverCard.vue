<script setup lang="ts">
import { HoverCardController } from '@umstack/core'
import type { HoverCardOptions } from '@umstack/core'
import type { HoverCardProps } from './hover-card-types.js'
import { useView, ViewRoot } from './use-view.js'
import '@umstack/core/css/hover-card'

const props = withDefaults(defineProps<HoverCardProps>(), { open: undefined })
const emit = defineEmits<{
  'update:open': [open: boolean]
  openChange: [open: boolean]
}>()
const content = useView<HoverCardProps, HoverCardOptions>(props, {
  onOpenChange(open) { emit('update:open', open); emit('openChange', open) },
}, HoverCardController)
</script>

<template>
  <ViewRoot :binding="content" tag="span" class="hover-card">
    <span class="hover-card-trigger"><slot /></span>
    <span class="hover-card-panel" popover="manual"><slot name="content" /></span>
  </ViewRoot>
</template>
