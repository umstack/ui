<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue'
import { Button } from '@umstack/vue/button'
import { Chip } from '@umstack/vue/chip'
import { EmptyState } from '@umstack/vue/empty-state'
import { Pagination } from '@umstack/vue/pagination'
import { SearchInput } from '@umstack/vue/search-input'
import { Select } from '@umstack/vue/select'
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '@umstack/vue/table'
import ScreenFrame from '../ScreenFrame.vue'
import { focusAfterUpdate, formatDate, formatNumber, nextLevel, type HeadingLevel, type LoadScreen, type ScreenLocale } from '../screen'
import { courseColors, filterList, listCount, listPageLabel, listTexts, loadList, startList, visibleList, type CourseRow, type ListState } from './list'

const { locale = 'en', headingLevel = 1, load = loadList } = defineProps<{
  locale?: ScreenLocale
  headingLevel?: HeadingLevel
  load?: LoadScreen<CourseRow[]>
}>()

const root = useTemplateRef<HTMLElement>('root')
const list = shallowRef(startList())
const texts = computed(() => listTexts[locale])
const visible = computed(() => visibleList(list.value))
const options = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => ({ value, label }))

function clear() {
  list.value = startList(list.value.rows)
  focusAfterUpdate(() => root.value, 'input')
}
</script>

<template>
  <ScreenFrame
    :title="texts.title" :subtitle="texts.subtitle" :empty-title="texts.emptyTitle" :empty-text="texts.emptyText"
    :message="listCount(list, locale)" :locale="locale" :heading-level="headingLevel" :load="load" @data="list = startList($event)"
  >
    <div ref="root" class="screen-stack">
      <div class="screen-row screen-row-end">
        <div class="screen-grow">
          <SearchInput :label="texts.search" :clear-label="texts.clearSearch" :value="list.query" :on-value-change="(query: string) => { list = filterList(list, { query }) }" />
        </div>
        <Select :label="texts.status" :options="options(texts.statuses)" :value="list.status" @selection-change="list = filterList(list, { status: $event as ListState['status'] })" />
        <Select :label="texts.format" :options="options(texts.formats)" :value="list.format" @selection-change="list = filterList(list, { format: $event as ListState['format'] })" />
      </div>
      <Table v-if="visible.rows.length > 0" :aria-label="texts.title">
        <TableHeader>
          <TableRow><TableColumn v-for="(label, key) in texts.columns" :key="key">{{ label }}</TableColumn></TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="row in visible.rows" :key="row.id">
            <TableCell>{{ row.name }}</TableCell>
            <TableCell>{{ row.teacher }}</TableCell>
            <TableCell><Chip size="sm" variant="flat" :color="courseColors[row.status]">{{ texts.statuses[row.status] }}</Chip></TableCell>
            <TableCell>{{ texts.formats[row.format] }}</TableCell>
            <TableCell>{{ formatDate(locale, row.starts) }}</TableCell>
            <TableCell>{{ formatNumber(locale, row.students) }}</TableCell>
          </TableRow>
        </TableBody>
      </Table>
      <EmptyState v-else :title="texts.noMatchTitle" :description="texts.noMatchText" :heading-level="nextLevel(headingLevel)">
        <template #action><Button @click="clear">{{ texts.clear }}</Button></template>
      </EmptyState>
      <Pagination
        v-if="visible.pages > 1" :total="visible.pages" :page="list.page" show-controls :label="texts.pages"
        :get-item-aria-label="listPageLabel(locale)" @page-change="list = { ...list, page: $event }"
      />
    </div>
  </ScreenFrame>
</template>
