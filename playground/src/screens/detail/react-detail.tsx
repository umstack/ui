/** @jsxImportSource react */
import { useRef, useState } from 'react'
import { BreadcrumbItem, Breadcrumbs } from '@umstack/react/breadcrumbs'
import { Button } from '@umstack/react/button'
import { Chip } from '@umstack/react/chip'
import { KeyValue, KeyValueItem } from '@umstack/react/key-value'
import { Tab, TabList, TabPanel, Tabs } from '@umstack/react/tabs'
import { Textarea } from '@umstack/react/textarea'
import { Timeline, TimelineItem } from '@umstack/react/timeline'
import { ScreenFrame, ScreenHeading } from '../react-screen'
import { focusAfterUpdate, formatDate, formatNumber, nextLevel, type ScreenProps } from '../screen'
import { addNote, detailTabs, detailTexts, loadDetail, openDetailTab, startDetail, togglePublished, writeNote, type CourseDetail } from './detail'

export function DetailScreen({ locale = 'en', headingLevel = 1, load = loadDetail }: ScreenProps<CourseDetail>) {
  const texts = detailTexts[locale]
  const root = useRef<HTMLDivElement>(null)
  const [detail, setDetail] = useState(() => startDetail())
  const { course } = detail

  return (
    <ScreenFrame {...texts} message={detail.message} locale={locale} headingLevel={headingLevel} load={load} onData={data => setDetail(startDetail(data))}>
      <div ref={root} className="screen-stack">
        <Breadcrumbs>
          <BreadcrumbItem href="/">{texts.home}</BreadcrumbItem>
          <BreadcrumbItem href="/courses">{texts.courses}</BreadcrumbItem>
          <BreadcrumbItem isCurrent>{course.name}</BreadcrumbItem>
        </Breadcrumbs>
        <div className="screen-row">
          <ScreenHeading level={nextLevel(headingLevel)}>{course.name}</ScreenHeading>
          <Chip size="sm" variant="flat" color={course.published ? 'success' : 'default'}>{course.published ? texts.published : texts.hidden}</Chip>
          <Button size="sm" color={course.published ? 'default' : 'primary'} onClick={() => setDetail(togglePublished(detail, locale))}>
            {course.published ? texts.hide : texts.publish}
          </Button>
        </div>
        <Tabs selectedKey={detail.tab} onSelectionChange={tab => setDetail(openDetailTab(detail, tab))}>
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
            <div className="screen-stack">
              <form
                className="screen-stack"
                noValidate
                onSubmit={event => {
                  event.preventDefault()
                  setDetail(addNote(detail, locale))
                  focusAfterUpdate(() => root.current, 'textarea')
                }}
              >
                <Textarea labelPlacement="outside" label={texts.note} value={detail.draft} errorMessage={detail.error} onValueChange={draft => setDetail(writeNote(detail, draft))} />
                <div className="screen-row"><Button type="submit" color="primary">{texts.addNote}</Button></div>
              </form>
              {course.notes.length === 0 && <p className="screen-text">{texts.noNotes}</p>}
              <ul className="screen-list">
                {course.notes.map(note => (
                  <li key={note.id}>
                    <div>
                      <p>{note.text}</p>
                      <p className="screen-text">{note.author}, <time dateTime={note.date}>{formatDate(locale, note.date, true)}</time></p>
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
