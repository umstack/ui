<script setup lang="ts">
import '@umstack/core/css/agenda-list'
import { getCurrentInstance } from 'vue'
import { AgendaListController } from '@umstack/core'
import type { AgendaListMoveEvent, AgendaListOptions, ScheduleEvent } from '@umstack/core'
import type { AgendaListProps } from './agenda-list-types.js'
import { useView, ViewRoot } from './use-view.js'

const props = defineProps<AgendaListProps>()
const emit = defineEmits<{
  selectEvent: [event: ScheduleEvent]
  eventMove: [move: AgendaListMoveEvent]
}>()
const instance = getCurrentInstance()

const hasMoveListener = () => Boolean(instance?.vnode.props?.onEventMove)
const content = useView<AgendaListProps, AgendaListOptions>(props, {
  onSelectEvent(event) { emit('selectEvent', event) },
  // Read for each update, because a parent can add its listener later.
  get onEventMove() { return hasMoveListener() ? (move: AgendaListMoveEvent) => emit('eventMove', move) : undefined },
}, AgendaListController)
</script>

<template>
  <ViewRoot :binding="content" class="agenda-list" :aria-label="label" />
</template>
