<script setup lang="ts">
import { MenubarController } from '@umstack/core'
import type { MenubarOptions } from '@umstack/core'
import type { MenubarProps } from './menubar-types.js'
import { useView, ViewRoot } from './use-view.js'
import '@umstack/core/css/menubar'

const props = defineProps<MenubarProps>()
const emit = defineEmits<{
  action: [key: string]
  openChange: [open: boolean]
}>()
const content = useView<MenubarProps, MenubarOptions>(props, {
  onAction(key) { emit('action', key) },
  onOpenChange(open) { emit('openChange', open) },
}, MenubarController)
</script>

<template>
  <ViewRoot :binding="content" tag="div" class="menubar" />
</template>
