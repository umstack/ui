/** @jsxImportSource @remix-run/component */
import { on, ref, type Handle } from '@remix-run/component'
import { Button } from '@umstack/remix/button'
import { Chip } from '@umstack/remix/chip'
import { Input } from '@umstack/remix/input'
import { Select } from '@umstack/remix/select'
import { Switch } from '@umstack/remix/switch'
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '@umstack/remix/table'
import { ScreenFrame } from '../remix-screen'
import { focusAfterUpdate, type ScreenProps } from '../screen'
import { changeNotifications, changeTopic, channels, hasUnsavedNotifications, isTopicLocked, loadNotifications, notificationsTexts, restoreNotifications, saveNotifications, startNotifications, topics, type NotificationsState, type NotificationValues } from './notifications'

export function NotificationsScreen(handle: Handle<ScreenProps<NotificationValues>>) {
  let root: HTMLElement | undefined
  let state = startNotifications()
  const setState = (next: NotificationsState) => {
    state = next
    void handle.update()
  }
  const change = (part: Partial<NotificationValues>) => setState(changeNotifications(state, part))

  return () => {
    const { locale = 'en', headingLevel = 1, load = loadNotifications } = handle.props
    const texts = notificationsTexts[locale]
    const { values } = state
    const look = hasUnsavedNotifications(state) ? 'dirty' : 'clean'
    return (
      <ScreenFrame {...texts} message={state.message} locale={locale} headingLevel={headingLevel} load={load} onData={(data: NotificationValues) => setState(startNotifications(data))}>
        <form
          class="screen-stack"
          noValidate
          mix={[
            ref((node: HTMLElement) => { root = node }),
            on('submit', event => {
              event.preventDefault()
              setState(saveNotifications(state, locale))
              focusAfterUpdate(() => root, 'input[aria-invalid="true"]')
            }),
          ]}
        >
          <Switch checked={values.paused} onValueChange={(paused: boolean) => change({ paused })}>{texts.pause}</Switch>
          <p class="screen-text">{texts.pauseHint}</p>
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
                        onValueChange={(isOn: boolean) => setState(changeTopic(state, topic, channel, isOn))}
                      />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div class="screen-row">
            <Select setup={{ labelPlacement: 'outside' }} label={texts.digest} options={texts.digestOptions} value={values.digest} onSelectionChange={(digest: string) => change({ digest: digest as NotificationValues['digest'] })} />
          </div>
          <Switch checked={values.quiet} onValueChange={(quiet: boolean) => change({ quiet })}>{texts.quiet}</Switch>
          {values.quiet ? (
            <div class="screen-grid">
              <Input setup={{ type: 'time', labelPlacement: 'outside', clearable: false }} label={texts.quietFrom} value={values.quietFrom} errorMessage={state.error} onValueChange={(quietFrom: string) => change({ quietFrom })} />
              <Input setup={{ type: 'time', labelPlacement: 'outside', clearable: false }} label={texts.quietTo} value={values.quietTo} onValueChange={(quietTo: string) => change({ quietTo })} />
            </div>
          ) : null}
          <div class="screen-row">
            <Button setup={{ type: 'submit', color: 'primary' }}>{texts.save}</Button>
            <Button setup={{ variant: 'light' }} mix={on('click', () => setState(restoreNotifications(state, locale)))}>{texts.defaults}</Button>
            {/* Colours are read once, so a new state needs a new chip. */}
            <Chip key={look} setup={{ size: 'sm', variant: 'flat', color: look === 'dirty' ? 'warning' : 'default' }}>{texts[look]}</Chip>
          </div>
        </form>
      </ScreenFrame>
    )
  }
}
