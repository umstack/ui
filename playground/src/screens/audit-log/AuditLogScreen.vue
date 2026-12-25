<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue'
import { Button } from '@umstack/vue/button'
import { Chip } from '@umstack/vue/chip'
import { EmptyState } from '@umstack/vue/empty-state'
import { SearchInput } from '@umstack/vue/search-input'
import { Select } from '@umstack/vue/select'
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '@umstack/vue/table'
import ScreenFrame from '../ScreenFrame.vue'
import { downloadFile, focusAfterUpdate, nextLevel, type HeadingLevel, type LoadScreen, type ScreenLocale } from '../screen'
import { auditCells, auditColumns, auditLogTexts, auditStatus, exportAuditLog, filterAuditLog, loadAuditLog, noteExport, severityColors, startAuditLog, visibleEvents, type AuditEvent } from './audit-log'

const { locale = 'en', headingLevel = 1, load = loadAuditLog } = defineProps<{
  locale?: ScreenLocale
  headingLevel?: HeadingLevel
  load?: LoadScreen<AuditEvent[]>
}>()

const root = useTemplateRef<HTMLElement>('root')
const log = shallowRef(startAuditLog())
const texts = computed(() => auditLogTexts[locale])
const events = computed(() => visibleEvents(log.value))
const severities = computed(() => Object.entries(texts.value.severities).map(([value, label]) => ({ value, label })))

function save(format: 'csv' | 'json') {
  downloadFile(exportAuditLog(log.value, format, locale))
  log.value = noteExport(log.value, locale)
}
function clear() {
  log.value = startAuditLog(log.value.events)
  focusAfterUpdate(() => root.value, 'input')
}
</script>

<template>
  <ScreenFrame
    :title="texts.title" :subtitle="texts.subtitle" :empty-title="texts.emptyTitle" :empty-text="texts.emptyText"
    :message="auditStatus(log, locale)" :locale="locale" :heading-level="headingLevel" :load="load" @data="log = startAuditLog($event)"
  >
    <div ref="root" class="screen-stack">
      <div class="screen-row screen-row-end">
        <div class="screen-grow">
          <SearchInput :label="texts.search" :clear-label="texts.clearSearch" :value="log.query" :on-value-change="(query: string) => { log = filterAuditLog(log, { query }) }" />
        </div>
        <Select :label="texts.severity" :options="severities" :value="log.severity" @selection-change="log = filterAuditLog(log, { severity: $event })" />
      </div>
      <template v-if="events.length > 0">
        <Table :aria-label="texts.title">
          <TableHeader>
            <TableRow><TableColumn v-for="column in auditColumns" :key="column">{{ texts.columns[column] }}</TableColumn></TableRow>
          </TableHeader>
          <TableBody>
            <TableRow v-for="event in events" :key="event.id">
              <TableCell v-for="column in auditColumns" :key="column">
                <Chip v-if="column === 'severity'" size="sm" variant="flat" :color="severityColors[event.severity]">{{ texts.severities[event.severity] }}</Chip>
                <template v-else>{{ auditCells(event, locale)[column] }}</template>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
        <div class="screen-row">
          <Button @click="save('csv')">{{ texts.csv }}</Button>
          <Button variant="light" @click="save('json')">{{ texts.json }}</Button>
        </div>
      </template>
      <EmptyState v-else :title="texts.noMatchTitle" :description="texts.noMatchText" :heading-level="nextLevel(headingLevel)">
        <template #action><Button @click="clear">{{ texts.clear }}</Button></template>
      </EmptyState>
    </div>
  </ScreenFrame>
</template>
