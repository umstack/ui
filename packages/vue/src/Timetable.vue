<script setup lang="ts">
import '@umstack/core/css/dropdown'
import '@umstack/core/css/timetable'
import { TimetableController } from '@umstack/core'
import type { TimetableEntry, TimetableMoveEvent, TimetableOptions, TimetableWeek } from '@umstack/core'
import type { TimetableProps } from './timetable-types.js'
import { useView, ViewRoot } from './use-view.js'

const props = defineProps<TimetableProps>()
const emit = defineEmits<{
  'update:room': [room: string]
  roomChange: [room: string]
  'update:week': [week: TimetableWeek | '']
  weekChange: [week: TimetableWeek | '']
  selectEntry: [entry: TimetableEntry]
  entryMove: [move: TimetableMoveEvent]
}>()
const content = useView<TimetableProps, TimetableOptions>(props, {
  onRoomChange(room) {
    emit('update:room', room)
    emit('roomChange', room)
  },
  onWeekChange(week) {
    emit('update:week', week)
    emit('weekChange', week)
  },
  onSelectEntry(entry) { emit('selectEntry', entry) },
  onEntryMove(move) { emit('entryMove', move) },
}, TimetableController)
</script>

<template>
  <ViewRoot :binding="content" class="timetable" :aria-label="label" />
</template>
