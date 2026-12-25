<script setup lang="ts">
import '@umstack/core/css/agenda-list'
import { getCurrentInstance, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { AgendaListController } from '@umstack/core'
import type { AgendaListMoveEvent, ScheduleEvent } from '@umstack/core'
import type { AgendaListProps } from './agenda-list-types.js'

const props = defineProps<AgendaListProps>()
const emit = defineEmits<{
  selectEvent: [event: ScheduleEvent]
  eventMove: [move: AgendaListMoveEvent]
}>()
const instance = getCurrentInstance()
const root = ref<HTMLElement>()
let controller: AgendaListController | undefined

const hasMoveListener = () => Boolean(instance?.vnode.props?.onEventMove)

onMounted(() => {
  controller = new AgendaListController(root.value!, () => ({
    ...props,
    onSelectEvent(event) { emit('selectEvent', event) },
    onEventMove: hasMoveListener() ? move => emit('eventMove', move) : undefined,
  }))
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="agenda-list" :aria-label="label"></section>
</template>
