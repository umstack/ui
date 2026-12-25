<script setup lang="ts">
import '@umstack/core/css/timetable'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { TimetableController } from '@umstack/core'
import type { TimetableEntry, TimetableMoveEvent } from '@umstack/core'
import type { TimetableProps } from './timetable-types.js'

const props = defineProps<TimetableProps>()
const emit = defineEmits<{
  'update:room': [room: string]
  roomChange: [room: string]
  selectEntry: [entry: TimetableEntry]
  entryMove: [move: TimetableMoveEvent]
}>()
const root = ref<HTMLElement>()
let controller: TimetableController | undefined

onMounted(() => {
  controller = new TimetableController(root.value!, () => ({
    ...props,
    onRoomChange(room) {
      emit('update:room', room)
      emit('roomChange', room)
    },
    onSelectEntry(entry) { emit('selectEntry', entry) },
    onEntryMove(move) { emit('entryMove', move) },
  }))
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="timetable" :aria-label="label"></section>
</template>
