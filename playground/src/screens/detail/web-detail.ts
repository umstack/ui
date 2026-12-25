import { focusAfterUpdate, formatDate, formatNumber, nextLevel, type ScreenProps } from '../screen'
import { button, heading, mountScreenFrame, node, onDetail, setAttributes, setFieldValue } from '../web-screen'
import { addNote, detailTabs, detailTexts, loadDetail, openDetailTab, startDetail, togglePublished, writeNote, type CourseDetail, type DetailState } from './detail'

/** Draws the screen into `host`. Returns a function that removes it. */
export function mountDetailScreen(host: HTMLElement, { locale = 'en', headingLevel = 1, load = loadDetail }: ScreenProps<CourseDetail> = {}): () => void {
  const texts = detailTexts[locale]
  const frame = mountScreenFrame(host, {
    ...texts,
    locale,
    headingLevel,
    load,
    content: data => {
      let detail = startDetail(data)
      const status = node('span')
      const toggleLabel = document.createTextNode('')
      const toggle = button(toggleLabel, { size: 'sm' }, () => show(togglePublished(detail, locale)))
      const history = node('div')
      const field = node('um-textarea', { label: texts.note, 'label-placement': 'outside' })
      const noNotes = node('p', { class: 'screen-text' }, texts.noNotes)
      const notes = node('ul', { class: 'screen-list' })

      const showField = () => {
        setAttributes(field, { 'error-message': detail.error })
        setFieldValue(field, detail.draft)
      }
      const show = (next: DetailState) => {
        detail = next
        const { course } = detail
        frame.setMessage(detail.message)
        status.replaceChildren(node('um-chip', { size: 'sm', variant: 'flat', color: course.published ? 'success' : 'default' }, course.published ? texts.published : texts.hidden))
        toggleLabel.data = course.published ? texts.hide : texts.publish
        setAttributes(toggle, { color: course.published ? 'default' : 'primary' })
        history.replaceChildren(node('um-timeline', { label: texts.tabs.history }, ...course.history.map(event =>
          node('um-timeline-item', { title: event.text, time: formatDate(locale, event.date, true), 'date-time': event.date }, event.author))))
        noNotes.hidden = course.notes.length > 0
        notes.replaceChildren(...course.notes.map(note => node('li', {}, node('div', {},
          node('p', {}, note.text),
          node('p', { class: 'screen-text' }, `${note.author}, `, node('time', { datetime: note.date }, formatDate(locale, note.date, true)))))))
        showField()
      }

      const form = node('form', { class: 'screen-stack', novalidate: true },
        field,
        node('div', { class: 'screen-row' }, button(texts.addNote, { type: 'submit', color: 'primary' })))
      form.addEventListener('submit', event => {
        event.preventDefault()
        show(addNote(detail, locale))
        focusAfterUpdate(() => form, 'textarea')
      })
      onDetail<{ value: string }>(field, 'um-value-change', ({ value }) => {
        detail = writeNote(detail, value)
        showField()
      })

      const { course } = detail
      const facts = Object.entries({
        [texts.fields.code]: course.code,
        [texts.fields.teacher]: course.teacher,
        [texts.fields.room]: course.room,
        [texts.fields.starts]: formatDate(locale, course.starts, true),
        [texts.fields.students]: formatNumber(locale, course.students),
      })
      const tabs = node('um-tabs', { 'default-selected-key': detail.tab },
        node('um-tab-list', { 'aria-label': texts.tabsLabel }, ...detailTabs.map(tab => node('um-tab', { 'tab-id': tab }, texts.tabs[tab]))),
        node('um-tab-panel', { 'tab-id': 'overview' },
          node('um-key-value', { divided: true }, ...facts.map(([label, value]) => node('um-key-value-item', { label }, value)))),
        node('um-tab-panel', { 'tab-id': 'history' }, history),
        node('um-tab-panel', { 'tab-id': 'notes' }, node('div', { class: 'screen-stack' }, form, noNotes, notes)))
      onDetail<{ key: string }>(tabs, 'selection-change', ({ key }) => { detail = openDetailTab(detail, key) })
      show(detail)

      return [node('div', { class: 'screen-stack' },
        node('um-breadcrumbs', {},
          node('um-breadcrumb-item', { href: '/' }, texts.home),
          node('um-breadcrumb-item', { href: '/courses' }, texts.courses),
          node('um-breadcrumb-item', { current: true }, course.name)),
        node('div', { class: 'screen-row' }, heading(nextLevel(headingLevel), course.name), status, toggle),
        tabs)]
    },
  })
  return frame.remove
}
