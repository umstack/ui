<script setup lang="ts">
import '@umstack/core/css/dropdown'
import '@umstack/core/css/resource-planner'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ResourcePlannerController } from '@umstack/core'
import type { ResourceAllocation, ResourceAllocationMoveEvent, ResourcePlannerOptions, ResourcePlannerView } from '@umstack/core'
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

const options = (): ResourcePlannerOptions => ({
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
})
// The controller fills the element and takes over what the server sent, so Vue must not touch it again.
const content = { innerHTML: ResourcePlannerController.html(options()) }

onMounted(() => {
  controller = new ResourcePlannerController(root.value!, options)
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="resource-planner" :aria-label="label" v-bind="content"></section>
</template>
