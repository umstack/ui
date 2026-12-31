<script setup lang="ts">
import '@umstack/core/css/dropdown'
import '@umstack/core/css/event-calendar'
import { EventCalendarController } from '@umstack/core'
import type { EventCalendarMoveEvent, EventCalendarOptions, EventCalendarView, ScheduleEvent } from '@umstack/core'
import type { EventCalendarProps } from './event-calendar-types.js'
import { useView, ViewRoot } from './use-view.js'

const props = defineProps<EventCalendarProps>()
const emit = defineEmits<{
  'update:view': [view: EventCalendarView]
  viewChange: [view: EventCalendarView]
  'update:date': [date: string]
  dateChange: [date: string]
  selectEvent: [event: ScheduleEvent]
  eventMove: [move: EventCalendarMoveEvent]
}>()
const content = useView<EventCalendarProps, EventCalendarOptions>(props, {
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
}, EventCalendarController)
</script>

<template>
  <ViewRoot :binding="content" class="event-calendar" :aria-label="label" />
</template>
