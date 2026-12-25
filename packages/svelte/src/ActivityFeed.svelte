<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { ActivityFeedController } from '@umstack/core'
  import type { ActivityFeedOptions } from '@umstack/core'
  import type { ActivityFeedProps } from './activity-feed.js'
  import '@umstack/core/css/activity-feed'

  let {
    items, label, groupBy, groupWindowMs, timeZone, filterable, filter, defaultFilter,
    expandedGroups, defaultExpandedGroups, pageSize, hasMore, loadingMore, typeLabels, labels,
    onFilterChange, onExpandedGroupsChange, onLoadMore, class: className, ...rest
  }: ActivityFeedProps = $props()

  let root: HTMLElement
  let controller: ActivityFeedController | undefined
  const options: ActivityFeedOptions = $derived({
    items, label, groupBy, groupWindowMs, timeZone, filterable, filter, defaultFilter,
    expandedGroups, defaultExpandedGroups, pageSize, hasMore, loadingMore, typeLabels, labels,
    onFilterChange, onExpandedGroupsChange, onLoadMore,
  })

  // The first content, for server rendering. It stays the same, so later updates leave the elements to the controller.
  const server = untrack(() => new ActivityFeedController(null, () => options).server())

  onMount(() => {
    controller = new ActivityFeedController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => { options; untrack(() => controller?.sync()) })
</script>

<section {...server.attributes} aria-label={label} {...rest} bind:this={root} class={['activity-feed', className]}>{@html server.html}</section>
