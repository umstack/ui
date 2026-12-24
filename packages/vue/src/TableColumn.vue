<script setup lang="ts">
import '@umstack/core/css/table'
import { computed, getCurrentInstance } from 'vue'

const props = withDefaults(defineProps<{
  pinned?: 'left' | 'right'
  sortable?: boolean
  sortDirection?: 'asc' | 'desc'
  width?: string | number
  colSpan?: number
}>(), {})

const emit = defineEmits<{
  sort: [direction: 'asc' | 'desc']
}>()

const instance = getCurrentInstance()

function hasSortListener() {
  const vnodeProps = instance?.vnode.props
  return Boolean(vnodeProps?.onSort || vnodeProps?.onSortOnce)
}

const style = computed(() => {
  if (props.width === undefined) return undefined
  return { width: typeof props.width === 'number' ? `${props.width}px` : props.width }
})

const ariaSort = computed(() =>
  props.sortDirection === 'asc'
    ? 'ascending'
    : props.sortDirection === 'desc'
      ? 'descending'
      : props.sortable
        ? 'none'
        : undefined,
)
</script>

<template>
  <th
    class="table-column-header"
    scope="col"
    :colspan="colSpan"
    :style="style"
    :data-pinned="pinned"
    :data-sortable="sortable ? '' : undefined"
    :data-sort-direction="sortDirection"
    :aria-sort="ariaSort"
  >
    <button
      v-if="sortable && hasSortListener()"
      type="button"
      class="table-sort-button"
      @click="emit('sort', sortDirection === 'asc' ? 'desc' : 'asc')"
    >
      <slot />
    </button>
    <slot v-else />
  </th>
</template>
