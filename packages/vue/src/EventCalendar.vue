<script setup lang="ts">
import '@umstack/core/css/dropdown'
import '@umstack/core/css/event-calendar'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { EventCalendarController } from '@umstack/core'
import type { EventCalendarMoveEvent, EventCalendarOptions, EventCalendarView, ScheduleEvent } from '@umstack/core'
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

const options = (): EventCalendarOptions => ({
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
})
// The controller fills the element and takes over what the server sent, so Vue must not touch it again.
const content = { innerHTML: EventCalendarController.html(options()) }

onMounted(() => {
  controller = new EventCalendarController(root.value!, options)
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="event-calendar" :aria-label="label" v-bind="content"></section>
</template>
