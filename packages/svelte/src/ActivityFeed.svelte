<script lang="ts">
  import { ActivityFeedController } from '@umstack/core'
  import type { ActivityFeedOptions } from '@umstack/core'
  import type { ActivityFeedProps } from './activity-feed.js'
  import { useView } from './use-view.svelte.js'
  import ViewContent from './ViewContent.svelte'
  import '@umstack/core/css/activity-feed'

  let {
    items, label, groupBy, groupWindowMs, timeZone, filterable, filter, defaultFilter,
    expandedGroups, defaultExpandedGroups, pageSize, hasMore, loadingMore, typeLabels, labels, i18n,
    onFilterChange, onExpandedGroupsChange, onLoadMore, class: className, ...rest
  }: ActivityFeedProps = $props()

  let root: HTMLElement
  const options: ActivityFeedOptions = $derived({
    items, label, groupBy, groupWindowMs, timeZone, filterable, filter, defaultFilter,
    expandedGroups, defaultExpandedGroups, pageSize, hasMore, loadingMore, typeLabels, labels, i18n,
    onFilterChange, onExpandedGroupsChange, onLoadMore,
  })
  const view = useView(() => root, () => options, ActivityFeedController)
</script>

<section aria-label={label} {...rest} {...view.attributes} bind:this={root} class={['activity-feed', className]}><ViewContent nodes={view.children} /></section>
