/** @jsxImportSource react */
import { useRef, useState } from 'react'
import { Button } from '@umstack/react/button'
import { Chip } from '@umstack/react/chip'
import { Input } from '@umstack/react/input'
import { Select } from '@umstack/react/select'
import { Switch } from '@umstack/react/switch'
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '@umstack/react/table'
import { ScreenFrame } from '../react-screen'
import { focusAfterUpdate, type ScreenProps } from '../screen'
import { changeNotifications, changeTopic, channels, hasUnsavedNotifications, isTopicLocked, loadNotifications, notificationsTexts, restoreNotifications, saveNotifications, startNotifications, topics, type NotificationValues } from './notifications'

export function NotificationsScreen({ locale = 'en', headingLevel = 1, load = loadNotifications }: ScreenProps<NotificationValues>) {
  const texts = notificationsTexts[locale]
  const root = useRef<HTMLFormElement>(null)
  const [state, setState] = useState(() => startNotifications())
  const { values } = state
  const change = (part: Partial<NotificationValues>) => setState(changeNotifications(state, part))
  const unsaved = hasUnsavedNotifications(state)

  return (
    <ScreenFrame {...texts} message={state.message} locale={locale} headingLevel={headingLevel} load={load} onData={data => setState(startNotifications(data))}>
      <form
        ref={root}
        className="screen-stack"
        noValidate
        onSubmit={event => {
          event.preventDefault()
          setState(saveNotifications(state, locale))
          focusAfterUpdate(() => root.current, 'input[aria-invalid="true"]')
        }}
      >
        <Switch checked={values.paused} onChange={event => change({ paused: event.currentTarget.checked })}>{texts.pause}</Switch>
        <p className="screen-text">{texts.pauseHint}</p>
        <Table aria-label={texts.table}>
          <TableHeader>
            <TableRow>
              <TableColumn>{texts.topic}</TableColumn>
              {channels.map(channel => <TableColumn key={channel}>{texts.channels[channel]}</TableColumn>)}
            </TableRow>
          </TableHeader>
          <TableBody>
            {topics.map(topic => (
              <TableRow key={topic}>
                <TableCell>{texts.topics[topic]}</TableCell>
                {channels.map(channel => (
                  <TableCell key={channel}>
                    <Switch
                      aria-label={texts.cell(texts.topics[topic], texts.channels[channel])}
                      checked={values.topics[topic][channel]}
                      disabled={isTopicLocked(values, topic, channel)}
                      onChange={event => setState(changeTopic(state, topic, channel, event.currentTarget.checked))}
                    />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <div className="screen-row">
          <Select label={texts.digest} options={texts.digestOptions} value={values.digest} onSelectionChange={digest => change({ digest: digest as NotificationValues['digest'] })} />
        </div>
        <Switch checked={values.quiet} onChange={event => change({ quiet: event.currentTarget.checked })}>{texts.quiet}</Switch>
        {values.quiet && (
          <div className="screen-grid">
            <Input label={texts.quietFrom} type="time" noClear value={values.quietFrom} errorMessage={state.error} onValueChange={quietFrom => change({ quietFrom })} />
            <Input label={texts.quietTo} type="time" noClear value={values.quietTo} onValueChange={quietTo => change({ quietTo })} />
          </div>
        )}
        <div className="screen-row">
          <Button type="submit" color="primary">{texts.save}</Button>
          <Button variant="light" onClick={() => setState(restoreNotifications(state, locale))}>{texts.defaults}</Button>
          <Chip size="sm" variant="flat" color={unsaved ? 'warning' : 'default'}>{unsaved ? texts.dirty : texts.clean}</Chip>
        </div>
      </form>
    </ScreenFrame>
  )
}
