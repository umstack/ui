<script setup lang="ts">
import { ContextMenuController } from '@umstack/core'
import type { ContextMenuAction, ContextMenuOptions } from '@umstack/core'
import type { ContextMenuProps } from './context-menu-types.js'
import { useView, ViewRoot } from './use-view.js'
import '@umstack/core/css/context-menu'

const props = defineProps<ContextMenuProps>()
const emit = defineEmits<{
  action: [action: ContextMenuAction]
  openChange: [open: boolean]
}>()
const content = useView<ContextMenuProps, ContextMenuOptions>(props, {
  onAction(action) { emit('action', action) },
  onOpenChange(open) { emit('openChange', open) },
}, ContextMenuController)
</script>

<template>
  <ViewRoot :binding="content" tag="div" class="context-menu">
    <slot />
    <div class="dropdown context-menu-popup" popover="manual"></div>
  </ViewRoot>
</template>
