/** @jsxImportSource @solidjs/web */
import { createSignal, For, Show } from 'solid-js'
import { BreadcrumbItem, Breadcrumbs } from '@umstack/solid/breadcrumbs'
import { Button } from '@umstack/solid/button'
import { Chip } from '@umstack/solid/chip'
import { KeyValue, KeyValueItem } from '@umstack/solid/key-value'
import { Tab, TabList, TabPanel, Tabs } from '@umstack/solid/tabs'
import { Textarea } from '@umstack/solid/textarea'
import { Timeline, TimelineItem } from '@umstack/solid/timeline'
import { ScreenFrame, ScreenHeading } from '../solid-screen'
import { focusAfterUpdate, formatDate, formatNumber, nextLevel, type ScreenProps } from '../screen'
import { addNote, detailTabs, detailTexts, loadDetail, openDetailTab, startDetail, togglePublished, writeNote, type CourseDetail } from './detail'

export function DetailScreen(props: ScreenProps<CourseDetail>) {
  const locale = () => props.locale ?? 'en'
  const level = () => props.headingLevel ?? 1
  const texts = () => detailTexts[locale()]
  let root: HTMLDivElement | undefined
  const [detail, setDetail] = createSignal(startDetail())
  const course = () => detail().course

  return (
    <ScreenFrame {...texts()} message={detail().message} locale={locale()} headingLevel={level()} load={props.load ?? loadDetail} onData={data => setDetail(startDetail(data))}>
      <div ref={root} class="screen-stack">
        <Breadcrumbs>
          <BreadcrumbItem href="/">{texts().home}</BreadcrumbItem>
          <BreadcrumbItem href="/courses">{texts().courses}</BreadcrumbItem>
          <BreadcrumbItem isCurrent>{course().name}</BreadcrumbItem>
        </Breadcrumbs>
        <div class="screen-row">
          <ScreenHeading level={nextLevel(level())}>{course().name}</ScreenHeading>
          <Chip size="sm" variant="flat" color={course().published ? 'success' : 'default'}>{course().published ? texts().published : texts().hidden}</Chip>
          <Button size="sm" color={course().published ? 'default' : 'primary'} onClick={() => setDetail(togglePublished(detail(), locale()))}>
            {course().published ? texts().hide : texts().publish}
          </Button>
        </div>
        <Tabs selectedKey={detail().tab} onSelectionChange={tab => setDetail(openDetailTab(detail(), tab))}>
          <TabList ariaLabel={texts().tabsLabel}>
            <For each={detailTabs}>{tab => <Tab id={tab}>{texts().tabs[tab]}</Tab>}</For>
          </TabList>
          <TabPanel id="overview">
            <KeyValue divided>
              <KeyValueItem label={texts().fields.code}>{course().code}</KeyValueItem>
              <KeyValueItem label={texts().fields.teacher}>{course().teacher}</KeyValueItem>
              <KeyValueItem label={texts().fields.room}>{course().room}</KeyValueItem>
              <KeyValueItem label={texts().fields.starts}>{formatDate(locale(), course().starts, true)}</KeyValueItem>
              <KeyValueItem label={texts().fields.students}>{formatNumber(locale(), course().students)}</KeyValueItem>
            </KeyValue>
          </TabPanel>
          <TabPanel id="history">
            <Timeline label={texts().tabs.history}>
              <For each={course().history}>
                {event => <TimelineItem title={event.text} time={formatDate(locale(), event.date, true)} dateTime={event.date}>{event.author}</TimelineItem>}
              </For>
            </Timeline>
          </TabPanel>
          <TabPanel id="notes">
            <div class="screen-stack">
              <form
                class="screen-stack"
                novalidate
                onSubmit={event => {
                  event.preventDefault()
                  setDetail(addNote(detail(), locale()))
                  focusAfterUpdate(() => root, 'textarea')
                }}
              >
                <Textarea labelPlacement="outside" label={texts().note} value={detail().draft} errorMessage={detail().error} onValueChange={draft => setDetail(writeNote(detail(), draft))} />
                <div class="screen-row"><Button type="submit" color="primary">{texts().addNote}</Button></div>
              </form>
              <Show when={course().notes.length === 0}><p class="screen-text">{texts().noNotes}</p></Show>
              <ul class="screen-list">
                <For each={course().notes}>
                  {note => (
                    <li>
                      <div>
                        <p>{note.text}</p>
                        <p class="screen-text">{note.author}, <time datetime={note.date}>{formatDate(locale(), note.date, true)}</time></p>
                      </div>
                    </li>
                  )}
                </For>
              </ul>
            </div>
          </TabPanel>
        </Tabs>
      </div>
    </ScreenFrame>
  )
}
