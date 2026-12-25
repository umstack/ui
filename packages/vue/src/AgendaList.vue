<script setup lang="ts">
import '@umstack/core/css/agenda-list'
import { getCurrentInstance, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { AgendaListController } from '@umstack/core'
import type { AgendaListMoveEvent, AgendaListOptions, ScheduleEvent } from '@umstack/core'
import type { AgendaListProps } from './agenda-list-types.js'
import { useI18n } from './i18n.js'

const props = defineProps<AgendaListProps>()
const emit = defineEmits<{
  selectEvent: [event: ScheduleEvent]
  eventMove: [move: AgendaListMoveEvent]
}>()
const instance = getCurrentInstance()
const root = ref<HTMLElement>()
let controller: AgendaListController | undefined

const hasMoveListener = () => Boolean(instance?.vnode.props?.onEventMove)

const contextI18n = useI18n()
const options = (): AgendaListOptions => ({
  ...props,
  i18n: props.i18n ?? contextI18n.value,
  onSelectEvent(event) { emit('selectEvent', event) },
  onEventMove: hasMoveListener() ? move => emit('eventMove', move) : undefined,
})
// The controller fills the element and takes over what the server sent, so Vue must not touch it again.
const content = { innerHTML: AgendaListController.html(options()) }

onMounted(() => {
  controller = new AgendaListController(root.value!, options)
  controller.connect()
})
watch(() => ({ ...props, contextI18n: contextI18n.value }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="agenda-list" :aria-label="label" v-bind="content"></section>
</template>
