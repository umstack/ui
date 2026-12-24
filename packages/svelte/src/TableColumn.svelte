<script lang="ts">
  import '@umstack/core/css/table'
  import type { Snippet } from 'svelte'

  interface Props {
    pinned?: 'left' | 'right'
    sortable?: boolean
    sortDirection?: 'asc' | 'desc'
    /** Renders the header of a sortable column as a button that requests the next direction. */
    onSort?: (direction: 'asc' | 'desc') => void
    width?: string | number
    colSpan?: number
    children?: Snippet
  }

  let {
    pinned,
    sortable,
    sortDirection,
    onSort,
    width,
    colSpan,
    children,
  }: Props = $props()

  let style = $derived(
    width !== undefined
      ? `width:${typeof width === 'number' ? `${width}px` : width}`
      : undefined
  )

  let ariaSort = $derived<'ascending' | 'descending' | 'none' | undefined>(
    sortDirection === 'asc'
      ? 'ascending'
      : sortDirection === 'desc'
        ? 'descending'
        : sortable
          ? 'none'
          : undefined
  )
</script>

<th
  class="table-column-header"
  scope="col"
  colspan={colSpan}
  {style}
  data-pinned={pinned}
  data-sortable={sortable ? '' : undefined}
  data-sort-direction={sortDirection}
  aria-sort={ariaSort}
>
  {#if sortable && onSort}
    <button
      type="button"
      class="table-sort-button"
      onclick={() => onSort(sortDirection === 'asc' ? 'desc' : 'asc')}
    >
      {#if children}{@render children()}{/if}
    </button>
  {:else if children}
    {@render children()}
  {/if}
</th>
