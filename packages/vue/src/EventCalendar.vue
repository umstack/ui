<script setup lang="ts">
import '@umstack/core/css/event-calendar'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { EventCalendarController } from '@umstack/core'
import type { EventCalendarMoveEvent, EventCalendarView, ScheduleEvent } from '@umstack/core'
import type { EventCalendarProps } from './event-calendar-types.js'

const props = defineProps<EventCalendarProps>()
const emit = defineEmits<{
  'update:view': [view: EventCalendarView]
  viewChange: [view: EventCalendarView]
  'update:date': [date: string]
  dateChange: [date: string]
  selectEvent: [event: ScheduleEvent]
  eventMove: [move: EventCalendarMoveEvent]
}>()
const root = ref<HTMLElement>()
let controller: EventCalendarController | undefined

onMounted(() => {
  controller = new EventCalendarController(root.value!, () => ({
    ...props,
    onViewChange(view) {
      emit('update:view', view)
      emit('viewChange', view)
    },
    onDateChange(date) {
      emit('update:date', date)
      emit('dateChange', date)
    },
    onSelectEvent(event) { emit('selectEvent', event) },
    onEventMove(move) { emit('eventMove', move) },
  }))
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="event-calendar" :aria-label="label"></section>
</template>
