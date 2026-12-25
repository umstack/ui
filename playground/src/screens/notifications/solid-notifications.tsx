/** @jsxImportSource @solidjs/web */
import { createSignal, For, Show } from 'solid-js'
import { Button } from '@umstack/solid/button'
import { Chip } from '@umstack/solid/chip'
import { Input } from '@umstack/solid/input'
import { Select } from '@umstack/solid/select'
import { Switch } from '@umstack/solid/switch'
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '@umstack/solid/table'
import { ScreenFrame } from '../solid-screen'
import { focusAfterUpdate, type ScreenProps } from '../screen'
import { changeNotifications, changeTopic, channels, hasUnsavedNotifications, isTopicLocked, loadNotifications, notificationsTexts, restoreNotifications, saveNotifications, startNotifications, topics, type NotificationValues } from './notifications'

export function NotificationsScreen(props: ScreenProps<NotificationValues>) {
  const locale = () => props.locale ?? 'en'
  const texts = () => notificationsTexts[locale()]
  let root: HTMLFormElement | undefined
  const [state, setState] = createSignal(startNotifications())
  const values = () => state().values
  const change = (part: Partial<NotificationValues>) => setState(changeNotifications(state(), part))
  const unsaved = () => hasUnsavedNotifications(state())

  return (
    <ScreenFrame {...texts()} message={state().message} locale={locale()} headingLevel={props.headingLevel ?? 1} load={props.load ?? loadNotifications} onData={data => setState(startNotifications(data))}>
      <form
        ref={root}
        class="screen-stack"
        novalidate
        onSubmit={event => {
          event.preventDefault()
          setState(saveNotifications(state(), locale()))
          focusAfterUpdate(() => root, 'input[aria-invalid="true"]')
        }}
      >
        <Switch checked={values().paused} onChange={event => change({ paused: event.currentTarget.checked })}>{texts().pause}</Switch>
        <p class="screen-text">{texts().pauseHint}</p>
        <Table aria-label={texts().table}>
          <TableHeader>
            <TableRow>
              <TableColumn>{texts().topic}</TableColumn>
              <For each={channels}>{channel => <TableColumn>{texts().channels[channel]}</TableColumn>}</For>
            </TableRow>
          </TableHeader>
          <TableBody>
            <For each={topics}>
              {topic => (
                <TableRow>
                  <TableCell>{texts().topics[topic]}</TableCell>
                  <For each={channels}>
                    {channel => (
                      <TableCell>
                        <Switch
                          aria-label={texts().cell(texts().topics[topic], texts().channels[channel])}
                          checked={values().topics[topic][channel]}
                          disabled={isTopicLocked(values(), topic, channel)}
                          onChange={event => setState(changeTopic(state(), topic, channel, event.currentTarget.checked))}
                        />
                      </TableCell>
                    )}
                  </For>
                </TableRow>
              )}
            </For>
          </TableBody>
        </Table>
        <div class="screen-row">
          <Select label={texts().digest} options={texts().digestOptions} value={values().digest} onSelectionChange={digest => change({ digest: digest as NotificationValues['digest'] })} />
        </div>
        <Switch checked={values().quiet} onChange={event => change({ quiet: event.currentTarget.checked })}>{texts().quiet}</Switch>
        <Show when={values().quiet}>
          <div class="screen-grid">
            <Input label={texts().quietFrom} type="time" clearable={false} value={values().quietFrom} errorMessage={state().error} onValueChange={quietFrom => change({ quietFrom })} />
            <Input label={texts().quietTo} type="time" clearable={false} value={values().quietTo} onValueChange={quietTo => change({ quietTo })} />
          </div>
        </Show>
        <div class="screen-row">
          <Button type="submit" color="primary">{texts().save}</Button>
          <Button variant="light" onClick={() => setState(restoreNotifications(state(), locale()))}>{texts().defaults}</Button>
          <Chip size="sm" variant="flat" color={unsaved() ? 'warning' : 'default'}>{unsaved() ? texts().dirty : texts().clean}</Chip>
        </div>
      </form>
    </ScreenFrame>
  )
}
