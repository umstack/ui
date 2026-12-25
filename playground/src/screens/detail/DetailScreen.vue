<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue'
import { BreadcrumbItem, Breadcrumbs } from '@umstack/vue/breadcrumbs'
import { Button } from '@umstack/vue/button'
import { Chip } from '@umstack/vue/chip'
import { KeyValue, KeyValueItem } from '@umstack/vue/key-value'
import { Tab, TabList, TabPanel, Tabs } from '@umstack/vue/tabs'
import { Textarea } from '@umstack/vue/textarea'
import { Timeline, TimelineItem } from '@umstack/vue/timeline'
import ScreenFrame from '../ScreenFrame.vue'
import { focusAfterUpdate, formatDate, formatNumber, nextLevel, tabFromEvent, type HeadingLevel, type LoadScreen, type ScreenLocale } from '../screen'
import { addNote, detailTabs, detailTexts, loadDetail, openDetailTab, startDetail, togglePublished, writeNote, type CourseDetail } from './detail'

const { locale = 'en', headingLevel = 1, load = loadDetail } = defineProps<{
  locale?: ScreenLocale
  headingLevel?: HeadingLevel
  load?: LoadScreen<CourseDetail>
}>()

const root = useTemplateRef<HTMLElement>('root')
const detail = shallowRef(startDetail())
const texts = computed(() => detailTexts[locale])
const course = computed(() => detail.value.course)

function openTab(event: Event) {
  const tab = tabFromEvent(event)
  if (tab) detail.value = openDetailTab(detail.value, tab)
}
function submit() {
  detail.value = addNote(detail.value, locale)
  focusAfterUpdate(() => root.value, 'textarea')
}
</script>

<template>
  <ScreenFrame
    :title="texts.title" :subtitle="texts.subtitle" :empty-title="texts.emptyTitle" :empty-text="texts.emptyText"
    :message="detail.message" :locale="locale" :heading-level="headingLevel" :load="load" @data="detail = startDetail($event)"
  >
    <div ref="root" class="screen-stack">
      <Breadcrumbs>
        <BreadcrumbItem href="/">{{ texts.home }}</BreadcrumbItem>
        <BreadcrumbItem href="/courses">{{ texts.courses }}</BreadcrumbItem>
        <BreadcrumbItem is-current>{{ course.name }}</BreadcrumbItem>
      </Breadcrumbs>
      <div class="screen-row">
        <component :is="`h${nextLevel(headingLevel)}`" class="screen-heading">{{ course.name }}</component>
        <Chip size="sm" variant="flat" :color="course.published ? 'success' : 'default'">{{ course.published ? texts.published : texts.hidden }}</Chip>
        <Button size="sm" :color="course.published ? 'default' : 'primary'" @click="detail = togglePublished(detail, locale)">
          {{ course.published ? texts.hide : texts.publish }}
        </Button>
      </div>
      <Tabs>
        <TabList :aria-label="texts.tabsLabel" @click="openTab" @keydown="openTab">
          <Tab v-for="tab in detailTabs" :key="tab" :tab-id="tab" :selected="detail.tab === tab">{{ texts.tabs[tab] }}</Tab>
        </TabList>
        <TabPanel tab-id="overview" :hidden="detail.tab !== 'overview'">
          <KeyValue divided>
            <KeyValueItem :label="texts.fields.code">{{ course.code }}</KeyValueItem>
            <KeyValueItem :label="texts.fields.teacher">{{ course.teacher }}</KeyValueItem>
            <KeyValueItem :label="texts.fields.room">{{ course.room }}</KeyValueItem>
            <KeyValueItem :label="texts.fields.starts">{{ formatDate(locale, course.starts, true) }}</KeyValueItem>
            <KeyValueItem :label="texts.fields.students">{{ formatNumber(locale, course.students) }}</KeyValueItem>
          </KeyValue>
        </TabPanel>
        <TabPanel tab-id="history" :hidden="detail.tab !== 'history'">
          <Timeline :label="texts.tabs.history">
            <TimelineItem v-for="event in course.history" :key="event.id" :title="event.text" :time="formatDate(locale, event.date, true)" :date-time="event.date">{{ event.author }}</TimelineItem>
          </Timeline>
        </TabPanel>
        <TabPanel tab-id="notes" :hidden="detail.tab !== 'notes'">
          <div class="screen-stack">
            <form class="screen-stack" novalidate @submit.prevent="submit">
              <Textarea :label="texts.note" label-placement="outside" :model-value="detail.draft" :error-message="detail.error" @update:model-value="detail = writeNote(detail, $event ?? '')" />
              <div class="screen-row"><Button type="submit" color="primary">{{ texts.addNote }}</Button></div>
            </form>
            <p v-if="course.notes.length === 0" class="screen-text">{{ texts.noNotes }}</p>
            <ul class="screen-list">
              <li v-for="note in course.notes" :key="note.id">
                <div>
                  <p>{{ note.text }}</p>
                  <p class="screen-text">{{ note.author }}, <time :datetime="note.date">{{ formatDate(locale, note.date, true) }}</time></p>
                </div>
              </li>
            </ul>
          </div>
        </TabPanel>
      </Tabs>
    </div>
  </ScreenFrame>
</template>
