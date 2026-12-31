<script setup lang="ts">
import '@umstack/core/css/dropdown'
import '@umstack/core/css/resource-planner'
import { ResourcePlannerController } from '@umstack/core'
import type { ResourceAllocation, ResourceAllocationMoveEvent, ResourcePlannerOptions, ResourcePlannerView } from '@umstack/core'
import type { ResourcePlannerProps } from './resource-planner-types.js'
import { useView, ViewRoot } from './use-view.js'

const props = defineProps<ResourcePlannerProps>()
const emit = defineEmits<{
  'update:view': [view: ResourcePlannerView]
  viewChange: [view: ResourcePlannerView]
  'update:date': [date: string]
  dateChange: [date: string]
  'update:group': [group: string]
  groupChange: [group: string]
  selectAllocation: [allocation: ResourceAllocation]
  allocationMove: [move: ResourceAllocationMoveEvent]
}>()
const content = useView<ResourcePlannerProps, ResourcePlannerOptions>(props, {
  onViewChange(view) {
    emit('update:view', view)
    emit('viewChange', view)
  },
  onDateChange(date) {
    emit('update:date', date)
    emit('dateChange', date)
  },
  onGroupChange(group) {
    emit('update:group', group)
    emit('groupChange', group)
  },
  onSelectAllocation(allocation) { emit('selectAllocation', allocation) },
  onAllocationMove(move) { emit('allocationMove', move) },
}, ResourcePlannerController)
</script>

<template>
  <ViewRoot :binding="content" class="resource-planner" :aria-label="label" />
</template>
