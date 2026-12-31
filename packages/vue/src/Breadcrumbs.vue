<script setup lang="ts">
import '@umstack/core/css/breadcrumbs'
import { onMounted, onUnmounted, onUpdated, ref, watch } from 'vue'
import { BreadcrumbsCollapseController, type BreadcrumbsCollapseOptions } from '@umstack/core'
import type { BreadcrumbUnderline, Size, Radius } from '@umstack/core/types'
import { useI18n } from './i18n.js'

const i18n = useI18n()

const props = withDefaults(defineProps<{
  size?: Size
  radius?: Radius
  color?: string
  underline?: BreadcrumbUnderline
  disabled?: boolean
  maxItems?: number
  itemsBeforeCollapse?: number
  itemsAfterCollapse?: number
  expandLabel?: string
  collapsedMenuLabel?: string
}>(), {})

const listRef = ref<HTMLOListElement | null>(null)
let controller: BreadcrumbsCollapseController | undefined

function syncCollapse() {
  const list = listRef.value
  if (!list) return
  if (props.maxItems === undefined) {
    controller?.disconnect()
    controller = undefined
    return
  }
  const options: BreadcrumbsCollapseOptions = {
    maxItems: props.maxItems,
    itemsBeforeCollapse: props.itemsBeforeCollapse,
    itemsAfterCollapse: props.itemsAfterCollapse,
    expandLabel: props.expandLabel,
    collapsedMenuLabel: props.collapsedMenuLabel,
  }
  if (!controller) {
    controller = new BreadcrumbsCollapseController(list, options)
    controller.connect()
  } else {
    controller.update(options)
  }
}

onMounted(syncCollapse)
onUpdated(syncCollapse)
watch(
  () => [props.maxItems, props.itemsBeforeCollapse, props.itemsAfterCollapse, props.expandLabel, props.collapsedMenuLabel, props.disabled],
  syncCollapse,
)
onUnmounted(() => {
  controller?.disconnect()
  controller = undefined
})
</script>

<template>
  <nav :aria-label="i18n.t('breadcrumbs.label', 'Breadcrumb')">
    <ol
      ref="listRef"
      class="breadcrumbs"
      :data-size="size"
      :data-radius="radius"
      :data-color="color"
      :data-underline="underline"
      :data-disabled="disabled ? 'true' : undefined"
    >
      <slot />
    </ol>
  </nav>
</template>
