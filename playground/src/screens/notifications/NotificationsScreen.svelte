<script lang="ts">
  import { Button } from '@umstack/svelte/button'
  import { Chip } from '@umstack/svelte/chip'
  import { Input } from '@umstack/svelte/input'
  import { Select } from '@umstack/svelte/select'
  import { Switch } from '@umstack/svelte/switch'
  import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '@umstack/svelte/table'
  import ScreenFrame from '../ScreenFrame.svelte'
  import { focusAfterUpdate, type ScreenProps } from '../screen'
  import { changeNotifications, changeTopic, channels, hasUnsavedNotifications, isTopicLocked, loadNotifications, notificationsTexts, restoreNotifications, saveNotifications, startNotifications, topics, type NotificationValues } from './notifications'

  let { locale = 'en', headingLevel = 1, load = loadNotifications }: ScreenProps<NotificationValues> = $props()

  let root = $state<HTMLElement>()
  let choices = $state.raw(startNotifications())
  const texts = $derived(notificationsTexts[locale])
  const values = $derived(choices.values)
  const unsaved = $derived(hasUnsavedNotifications(choices))

  function change(part: Partial<NotificationValues>) {
    choices = changeNotifications(choices, part)
  }
</script>

<ScreenFrame {...texts} message={choices.message} {locale} {headingLevel} {load} onData={data => { choices = startNotifications(data) }}>
  <form
    bind:this={root}
    class="screen-stack"
    novalidate
    onsubmit={event => {
      event.preventDefault()
      choices = saveNotifications(choices, locale)
      focusAfterUpdate(() => root, 'input[aria-invalid="true"]')
    }}
  >
    <Switch checked={values.paused} onValueChange={paused => change({ paused })}>{texts.pause}</Switch>
    <p class="screen-text">{texts.pauseHint}</p>
    <Table aria-label={texts.table}>
      <TableHeader>
        <TableRow>
          <TableColumn>{texts.topic}</TableColumn>
          {#each channels as channel (channel)}<TableColumn>{texts.channels[channel]}</TableColumn>{/each}
        </TableRow>
      </TableHeader>
      <TableBody>
        {#each topics as topic (topic)}
          <TableRow>
            <TableCell>{texts.topics[topic]}</TableCell>
            {#each channels as channel (channel)}
              <TableCell>
                <Switch
                  ariaLabel={texts.cell(texts.topics[topic], texts.channels[channel])}
                  checked={values.topics[topic][channel]}
                  disabled={isTopicLocked(values, topic, channel)}
                  onValueChange={on => { choices = changeTopic(choices, topic, channel, on) }}
                />
              </TableCell>
            {/each}
          </TableRow>
        {/each}
      </TableBody>
    </Table>
    <div class="screen-row">
      <Select label={texts.digest} options={texts.digestOptions} value={values.digest} onSelectionChange={digest => change({ digest: digest as NotificationValues['digest'] })} />
    </div>
    <Switch checked={values.quiet} onValueChange={quiet => change({ quiet })}>{texts.quiet}</Switch>
    {#if values.quiet}
      <div class="screen-grid">
        <Input label={texts.quietFrom} type="time" clearable={false} errorMessage={choices.error} bind:value={() => values.quietFrom, (quietFrom = '') => change({ quietFrom })} />
        <Input label={texts.quietTo} type="time" clearable={false} bind:value={() => values.quietTo, (quietTo = '') => change({ quietTo })} />
      </div>
    {/if}
    <div class="screen-row">
      <Button type="submit" color="primary">{texts.save}</Button>
      <Button variant="light" onclick={() => { choices = restoreNotifications(choices, locale) }}>{texts.defaults}</Button>
      <Chip size="sm" variant="flat" color={unsaved ? 'warning' : 'default'}>{unsaved ? texts.dirty : texts.clean}</Chip>
    </div>
  </form>
</ScreenFrame>
