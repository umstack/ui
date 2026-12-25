<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ActivityFeedController } from '@umstack/core'
import type { ActivityFeedProps } from './activity-feed-types.js'
import '@umstack/core/css/activity-feed'

const props = withDefaults(defineProps<ActivityFeedProps>(), {
  filterable: undefined,
  hasMore: undefined,
  loadingMore: undefined,
})
const emit = defineEmits<{
  'update:filter': [filter: string | null]
  filterChange: [filter: string | null]
  'update:expandedGroups': [keys: string[]]
  expandedGroupsChange: [keys: string[]]
  loadMore: []
}>()
const root = ref<HTMLElement>()
let controller: ActivityFeedController | undefined

onMounted(() => {
  controller = new ActivityFeedController(root.value!, () => ({
    ...props,
    onFilterChange(filter) { emit('update:filter', filter); emit('filterChange', filter) },
    onExpandedGroupsChange(keys) { emit('update:expandedGroups', keys); emit('expandedGroupsChange', keys) },
    onLoadMore() { emit('loadMore') },
  }))
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="activity-feed" :aria-label="label"></section>
</template>
