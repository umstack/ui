<script lang="ts">
  import { BreadcrumbItem, Breadcrumbs } from '@umstack/svelte/breadcrumbs'
  import { Button } from '@umstack/svelte/button'
  import { Chip } from '@umstack/svelte/chip'
  import { KeyValue, KeyValueItem } from '@umstack/svelte/key-value'
  import { Tab, TabList, TabPanel, Tabs } from '@umstack/svelte/tabs'
  import { Textarea } from '@umstack/svelte/textarea'
  import { Timeline, TimelineItem } from '@umstack/svelte/timeline'
  import ScreenFrame from '../ScreenFrame.svelte'
  import { focusAfterUpdate, formatDate, formatNumber, nextLevel, tabFromEvent, type ScreenProps } from '../screen'
  import { addNote, detailTabs, detailTexts, loadDetail, openDetailTab, startDetail, togglePublished, writeNote, type CourseDetail } from './detail'

  let { locale = 'en', headingLevel = 1, load = loadDetail }: ScreenProps<CourseDetail> = $props()

  let root = $state<HTMLElement>()
  let detail = $state.raw(startDetail())
  const texts = $derived(detailTexts[locale])
  const course = $derived(detail.course)

  function openTab(event: Event) {
    const tab = tabFromEvent(event)
    if (tab) detail = openDetailTab(detail, tab)
  }
</script>

<ScreenFrame {...texts} message={detail.message} {locale} {headingLevel} {load} onData={data => { detail = startDetail(data) }}>
  <div bind:this={root} class="screen-stack">
    <Breadcrumbs>
      <BreadcrumbItem href="/">{texts.home}</BreadcrumbItem>
      <BreadcrumbItem href="/courses">{texts.courses}</BreadcrumbItem>
      <BreadcrumbItem isCurrent>{course.name}</BreadcrumbItem>
    </Breadcrumbs>
    <div class="screen-row">
      <svelte:element this={`h${nextLevel(headingLevel)}`} class="screen-heading">{course.name}</svelte:element>
      <Chip size="sm" variant="flat" color={course.published ? 'success' : 'default'}>{course.published ? texts.published : texts.hidden}</Chip>
      <Button size="sm" color={course.published ? 'default' : 'primary'} onclick={() => { detail = togglePublished(detail, locale) }}>
        {course.published ? texts.hide : texts.publish}
      </Button>
    </div>
    <Tabs>
      <div role="presentation" onclick={openTab} onkeydown={openTab}>
        <TabList ariaLabel={texts.tabsLabel}>
          {#each detailTabs as tab (tab)}<Tab tabId={tab} selected={detail.tab === tab}>{texts.tabs[tab]}</Tab>{/each}
        </TabList>
      </div>
      <TabPanel tabId="overview" hidden={detail.tab !== 'overview'}>
        <KeyValue divided>
          <KeyValueItem label={texts.fields.code}>{course.code}</KeyValueItem>
          <KeyValueItem label={texts.fields.teacher}>{course.teacher}</KeyValueItem>
          <KeyValueItem label={texts.fields.room}>{course.room}</KeyValueItem>
          <KeyValueItem label={texts.fields.starts}>{formatDate(locale, course.starts, true)}</KeyValueItem>
          <KeyValueItem label={texts.fields.students}>{formatNumber(locale, course.students)}</KeyValueItem>
        </KeyValue>
      </TabPanel>
      <TabPanel tabId="history" hidden={detail.tab !== 'history'}>
        <Timeline label={texts.tabs.history}>
          {#each course.history as event (event.id)}
            <TimelineItem title={event.text} time={formatDate(locale, event.date, true)} dateTime={event.date}>{event.author}</TimelineItem>
          {/each}
        </Timeline>
      </TabPanel>
      <TabPanel tabId="notes" hidden={detail.tab !== 'notes'}>
        <div class="screen-stack">
          <form
            class="screen-stack"
            novalidate
            onsubmit={event => {
              event.preventDefault()
              detail = addNote(detail, locale)
              focusAfterUpdate(() => root, 'textarea')
            }}
          >
            <Textarea label={texts.note} labelPlacement="outside" errorMessage={detail.error} bind:value={() => detail.draft, draft => { detail = writeNote(detail, draft ?? '') }} />
            <div class="screen-row"><Button type="submit" color="primary">{texts.addNote}</Button></div>
          </form>
          {#if course.notes.length === 0}<p class="screen-text">{texts.noNotes}</p>{/if}
          <ul class="screen-list">
            {#each course.notes as note (note.id)}
              <li>
                <div>
                  <p>{note.text}</p>
                  <p class="screen-text">{note.author}, <time datetime={note.date}>{formatDate(locale, note.date, true)}</time></p>
                </div>
              </li>
            {/each}
          </ul>
        </div>
      </TabPanel>
    </Tabs>
  </div>
</ScreenFrame>
