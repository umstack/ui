import { focusAfterUpdate, type ScreenProps } from '../screen'
import { button, mountScreenFrame, node, onDetail, setAttributes, setFieldValue, table } from '../web-screen'
import { changeNotifications, changeTopic, channels, hasUnsavedNotifications, isTopicLocked, loadNotifications, notificationsTexts, restoreNotifications, saveNotifications, startNotifications, topics, type NotificationsState, type NotificationValues } from './notifications'

type Toggle = HTMLElement & { checked: boolean }

/** Draws the screen into `host`. Returns a function that removes it. */
export function mountNotificationsScreen(host: HTMLElement, { locale = 'en', headingLevel = 1, load = loadNotifications }: ScreenProps<NotificationValues> = {}): () => void {
  const texts = notificationsTexts[locale]
  const frame = mountScreenFrame(host, {
    ...texts,
    locale,
    headingLevel,
    load,
    content: data => {
      let state = startNotifications(data)
      const change = (part: Partial<NotificationValues>) => show(changeNotifications(state, part))
      const toggle = (name: 'paused' | 'quiet', label: string) => {
        const field = node<Toggle>('um-switch', { checked: data[name] }, label)
        onDetail<{ checked: boolean }>(field, 'um-change', ({ checked }) => change({ [name]: checked }))
        return field
      }
      const time = (name: 'quietFrom' | 'quietTo') => {
        const field = node('um-input', { label: texts[name], type: 'time', clearable: 'false', value: data[name] })
        onDetail<{ value: string }>(field, 'um-value-change', ({ value }) => change({ [name]: value }))
        return field
      }
      const paused = toggle('paused', texts.pause)
      const quiet = toggle('quiet', texts.quiet)
      const quietFrom = time('quietFrom')
      const quietTo = time('quietTo')
      const times = node('div', { class: 'screen-grid' }, quietFrom, quietTo)
      const digest = node('um-select', { label: texts.digest, options: JSON.stringify(texts.digestOptions), value: data.digest })
      onDetail<{ value: NotificationValues['digest'] }>(digest, 'um-selection-change', ({ value }) => change({ digest: value }))
      const status = node('span')
      const cells = topics.map(topic => channels.map(channel => {
        const field = node<Toggle>('um-switch', { 'aria-label': texts.cell(texts.topics[topic], texts.channels[channel]) })
        onDetail<{ checked: boolean }>(field, 'um-change', ({ checked }) => show(changeTopic(state, topic, channel, checked)))
        return { topic, channel, field }
      }))

      const show = (next: NotificationsState) => {
        state = next
        const { values } = state
        const unsaved = hasUnsavedNotifications(state)
        frame.setMessage(state.message)
        paused.checked = values.paused
        quiet.checked = values.quiet
        for (const { topic, channel, field } of cells.flat()) {
          setAttributes(field, { disabled: isTopicLocked(values, topic, channel) })
          field.checked = values.topics[topic][channel]
        }
        setAttributes(digest, { value: values.digest })
        // Hidden with its fields, so the layout of the row cannot bring them back.
        if (values.quiet) quietRow.replaceChildren(times)
        else times.remove()
        setAttributes(quietFrom, { 'error-message': state.error })
        setFieldValue(quietFrom, values.quietFrom)
        setFieldValue(quietTo, values.quietTo)
        status.replaceChildren(node('um-chip', { size: 'sm', variant: 'flat', color: unsaved ? 'warning' : 'default' }, unsaved ? texts.dirty : texts.clean))
      }

      const quietRow = node('div')
      const form = node('form', { class: 'screen-stack', novalidate: true },
        paused,
        node('p', { class: 'screen-text' }, texts.pauseHint),
        table(texts.table, [texts.topic, ...channels.map(channel => texts.channels[channel])],
          cells.map((row, index) => [texts.topics[topics[index]!], ...row.map(({ field }) => field)])),
        node('div', { class: 'screen-row' }, digest),
        quiet,
        quietRow,
        node('div', { class: 'screen-row' },
          button(texts.save, { type: 'submit', color: 'primary' }),
          button(texts.defaults, { variant: 'light' }, () => show(restoreNotifications(state, locale))),
          status))
      form.addEventListener('submit', event => {
        event.preventDefault()
        show(saveNotifications(state, locale))
        focusAfterUpdate(() => form, 'input[aria-invalid="true"]')
      })
      show(state)
      return [form]
    },
  })
  return frame.remove
}
