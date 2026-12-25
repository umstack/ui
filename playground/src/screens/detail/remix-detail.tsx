/** @jsxImportSource @remix-run/component */
import { on, ref, type Handle } from '@remix-run/component'
import { BreadcrumbItem, Breadcrumbs } from '@umstack/remix/breadcrumbs'
import { Button } from '@umstack/remix/button'
import { Chip } from '@umstack/remix/chip'
import { KeyValue, KeyValueItem } from '@umstack/remix/key-value'
import { Tab, TabList, TabPanel, Tabs } from '@umstack/remix/tabs'
import { Textarea } from '@umstack/remix/textarea'
import { Timeline, TimelineItem } from '@umstack/remix/timeline'
import { ScreenFrame, ScreenHeading } from '../remix-screen'
import { focusAfterUpdate, formatDate, formatNumber, nextLevel, type ScreenProps } from '../screen'
import { addNote, detailTabs, detailTexts, loadDetail, openDetailTab, startDetail, togglePublished, writeNote, type CourseDetail, type DetailState } from './detail'

export function DetailScreen(handle: Handle<ScreenProps<CourseDetail>>) {
  let root: HTMLElement | undefined
  let detail = startDetail()
  const setDetail = (next: DetailState) => {
    detail = next
    void handle.update()
  }

  return () => {
    const { locale = 'en', headingLevel = 1, load = loadDetail } = handle.props
    const texts = detailTexts[locale]
    const { course } = detail
    const look = course.published ? 'published' : 'hidden'
    return (
      <ScreenFrame {...texts} message={detail.message} locale={locale} headingLevel={headingLevel} load={load} onData={(data: CourseDetail) => setDetail(startDetail(data))}>
        <div class="screen-stack" mix={ref((node: HTMLElement) => { root = node })}>
          <Breadcrumbs>
            <BreadcrumbItem href="/">{texts.home}</BreadcrumbItem>
            <BreadcrumbItem href="/courses">{texts.courses}</BreadcrumbItem>
            <BreadcrumbItem isCurrent>{course.name}</BreadcrumbItem>
          </Breadcrumbs>
          <div class="screen-row">
            <ScreenHeading level={nextLevel(headingLevel)}>{course.name}</ScreenHeading>
            {/* Colours are read once, so a new state needs a new chip. */}
            <Chip key={look} setup={{ size: 'sm', variant: 'flat', color: course.published ? 'success' : 'default' }}>{texts[look]}</Chip>
            <Button setup={{ size: 'sm', color: 'primary' }} mix={on('click', () => setDetail(togglePublished(detail, locale)))}>
              {course.published ? texts.hide : texts.publish}
            </Button>
          </div>
          <Tabs selectedKey={detail.tab} onSelectionChange={(tab: string) => setDetail(openDetailTab(detail, tab))}>
            <TabList ariaLabel={texts.tabsLabel}>
              {detailTabs.map(tab => <Tab key={tab} id={tab}>{texts.tabs[tab]}</Tab>)}
            </TabList>
            <TabPanel id="overview">
              <KeyValue divided>
                <KeyValueItem label={texts.fields.code}>{course.code}</KeyValueItem>
                <KeyValueItem label={texts.fields.teacher}>{course.teacher}</KeyValueItem>
                <KeyValueItem label={texts.fields.room}>{course.room}</KeyValueItem>
                <KeyValueItem label={texts.fields.starts}>{formatDate(locale, course.starts, true)}</KeyValueItem>
                <KeyValueItem label={texts.fields.students}>{formatNumber(locale, course.students)}</KeyValueItem>
              </KeyValue>
            </TabPanel>
            <TabPanel id="history">
              <Timeline label={texts.tabs.history}>
                {course.history.map(event => (
                  <TimelineItem key={event.id} title={event.text} time={formatDate(locale, event.date, true)} dateTime={event.date}>{event.author}</TimelineItem>
                ))}
              </Timeline>
            </TabPanel>
            <TabPanel id="notes">
              <div class="screen-stack">
                <form
                  class="screen-stack"
                  noValidate
                  mix={on('submit', event => {
                    event.preventDefault()
                    setDetail(addNote(detail, locale))
                    focusAfterUpdate(() => root, 'textarea')
                  })}
                >
                  <Textarea setup={{ labelPlacement: 'outside' }} label={texts.note} value={detail.draft} errorMessage={detail.error} onValueChange={(draft: string) => setDetail(writeNote(detail, draft))} />
                  <div class="screen-row"><Button setup={{ type: 'submit', color: 'primary' }}>{texts.addNote}</Button></div>
                </form>
                {course.notes.length === 0 ? <p class="screen-text">{texts.noNotes}</p> : null}
                <ul class="screen-list">
                  {course.notes.map(note => (
                    <li key={note.id}>
                      <div>
                        <p>{note.text}</p>
                        <p class="screen-text">{note.author}, <time dateTime={note.date}>{formatDate(locale, note.date, true)}</time></p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </TabPanel>
          </Tabs>
        </div>
      </ScreenFrame>
    )
  }
}
