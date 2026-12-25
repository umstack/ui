<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue'
import { Button } from '@umstack/vue/button'
import { Chip } from '@umstack/vue/chip'
import { Input } from '@umstack/vue/input'
import { Select } from '@umstack/vue/select'
import { Switch } from '@umstack/vue/switch'
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '@umstack/vue/table'
import ScreenFrame from '../ScreenFrame.vue'
import { focusAfterUpdate, type HeadingLevel, type LoadScreen, type ScreenLocale } from '../screen'
import { changeNotifications, changeTopic, channels, hasUnsavedNotifications, isTopicLocked, loadNotifications, notificationsTexts, restoreNotifications, saveNotifications, startNotifications, topics, type NotificationValues } from './notifications'

const { locale = 'en', headingLevel = 1, load = loadNotifications } = defineProps<{
  locale?: ScreenLocale
  headingLevel?: HeadingLevel
  load?: LoadScreen<NotificationValues>
}>()

const root = useTemplateRef<HTMLElement>('root')
const state = shallowRef(startNotifications())
const texts = computed(() => notificationsTexts[locale])
const values = computed(() => state.value.values)
const unsaved = computed(() => hasUnsavedNotifications(state.value))

function change(part: Partial<NotificationValues>) {
  state.value = changeNotifications(state.value, part)
}
function save() {
  state.value = saveNotifications(state.value, locale)
  focusAfterUpdate(() => root.value, 'input[aria-invalid="true"]')
}
</script>

<template>
  <ScreenFrame
    :title="texts.title" :subtitle="texts.subtitle" :empty-title="texts.emptyTitle" :empty-text="texts.emptyText"
    :message="state.message" :locale="locale" :heading-level="headingLevel" :load="load" @data="state = startNotifications($event)"
  >
    <form ref="root" class="screen-stack" novalidate @submit.prevent="save">
      <Switch :model-value="values.paused" @update:model-value="change({ paused: $event })">{{ texts.pause }}</Switch>
      <p class="screen-text">{{ texts.pauseHint }}</p>
      <Table :aria-label="texts.table">
        <TableHeader>
          <TableRow>
            <TableColumn>{{ texts.topic }}</TableColumn>
            <TableColumn v-for="channel in channels" :key="channel">{{ texts.channels[channel] }}</TableColumn>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="topic in topics" :key="topic">
            <TableCell>{{ texts.topics[topic] }}</TableCell>
            <TableCell v-for="channel in channels" :key="channel">
              <Switch
                :aria-label="texts.cell(texts.topics[topic], texts.channels[channel])"
                :model-value="values.topics[topic][channel]" :disabled="isTopicLocked(values, topic, channel)"
                @update:model-value="state = changeTopic(state, topic, channel, $event)"
              />
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
      <div class="screen-row">
        <Select :label="texts.digest" :options="texts.digestOptions" :value="values.digest" @selection-change="change({ digest: $event as NotificationValues['digest'] })" />
      </div>
      <Switch :model-value="values.quiet" @update:model-value="change({ quiet: $event })">{{ texts.quiet }}</Switch>
      <div v-if="values.quiet" class="screen-grid">
        <Input :label="texts.quietFrom" type="time" :clearable="false" :model-value="values.quietFrom" :error-message="state.error" @update:model-value="change({ quietFrom: $event })" />
        <Input :label="texts.quietTo" type="time" :clearable="false" :model-value="values.quietTo" @update:model-value="change({ quietTo: $event })" />
      </div>
      <div class="screen-row">
        <Button type="submit" color="primary">{{ texts.save }}</Button>
        <Button variant="light" @click="state = restoreNotifications(state, locale)">{{ texts.defaults }}</Button>
        <Chip size="sm" variant="flat" :color="unsaved ? 'warning' : 'default'">{{ unsaved ? texts.dirty : texts.clean }}</Chip>
      </div>
    </form>
  </ScreenFrame>
</template>
