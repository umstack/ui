<script setup lang="ts">
import '@umstack/core/css/resource-planner'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ResourcePlannerController } from '@umstack/core'
import type { ResourceAllocation, ResourceAllocationMoveEvent, ResourcePlannerView } from '@umstack/core'
import type { ResourcePlannerProps } from './resource-planner-types.js'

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
const root = ref<HTMLElement>()
let controller: ResourcePlannerController | undefined

onMounted(() => {
  controller = new ResourcePlannerController(root.value!, () => ({
    ...props,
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
  }))
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="resource-planner" :aria-label="label"></section>
</template>
