<script setup lang="ts">
import '@umstack/core/css/dropdown'
import '@umstack/core/css/timetable'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { TimetableController } from '@umstack/core'
import type { TimetableEntry, TimetableMoveEvent, TimetableOptions, TimetableWeek } from '@umstack/core'
import type { TimetableProps } from './timetable-types.js'
import { useI18n } from './i18n.js'

const props = defineProps<TimetableProps>()
const emit = defineEmits<{
  'update:room': [room: string]
  roomChange: [room: string]
  'update:week': [week: TimetableWeek | '']
  weekChange: [week: TimetableWeek | '']
  selectEntry: [entry: TimetableEntry]
  entryMove: [move: TimetableMoveEvent]
}>()
const root = ref<HTMLElement>()
let controller: TimetableController | undefined

const contextI18n = useI18n()
const options = (): TimetableOptions => ({
  ...props,
  i18n: props.i18n ?? contextI18n.value,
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
})
// The controller fills the element and takes over what the server sent, so Vue must not touch it again.
const content = { innerHTML: TimetableController.html(options()) }

onMounted(() => {
  controller = new TimetableController(root.value!, options)
  controller.connect()
})
watch(() => ({ ...props, contextI18n: contextI18n.value }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="timetable" :aria-label="label" v-bind="content"></section>
</template>
