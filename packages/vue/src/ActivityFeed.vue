<script setup lang="ts">
import { ActivityFeedController } from '@umstack/core'
import type { ActivityFeedOptions } from '@umstack/core'
import type { ActivityFeedProps } from './activity-feed-types.js'
import { useView, ViewRoot } from './use-view.js'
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
const content = useView<ActivityFeedProps, ActivityFeedOptions>(props, {
  onFilterChange(filter) { emit('update:filter', filter); emit('filterChange', filter) },
  onExpandedGroupsChange(keys) { emit('update:expandedGroups', keys); emit('expandedGroupsChange', keys) },
  onLoadMore() { emit('loadMore') },
}, ActivityFeedController)
</script>

<template>
  <ViewRoot :binding="content" class="activity-feed" :aria-label="label" />
</template>
