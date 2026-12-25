<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ActivityFeedController } from '@umstack/core'
import type { ActivityFeedOptions } from '@umstack/core'
import type { ActivityFeedProps } from './activity-feed-types.js'
import { useServerView } from './server-view.js'
import { useI18n } from './i18n.js'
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

const contextI18n = useI18n()
const options = (): ActivityFeedOptions => ({
  ...props,
  i18n: props.i18n ?? contextI18n.value,
  onFilterChange(filter) { emit('update:filter', filter); emit('filterChange', filter) },
  onExpandedGroupsChange(keys) { emit('update:expandedGroups', keys); emit('expandedGroupsChange', keys) },
  onLoadMore() { emit('loadMore') },
})
const server = useServerView(() => new ActivityFeedController(null, options))
onMounted(() => {
  controller = new ActivityFeedController(root.value!, options)
  controller.connect()
})
watch(() => ({ ...props, contextI18n: contextI18n.value }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="activity-feed" v-bind="server?.attributes" :aria-label="label" v-html="server?.html"></section>
</template>
