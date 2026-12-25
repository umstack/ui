<script lang="ts">
  import { Button } from '@umstack/svelte/button'
  import { Chip } from '@umstack/svelte/chip'
  import { Input } from '@umstack/svelte/input'
  import { Select } from '@umstack/svelte/select'
  import { Switch } from '@umstack/svelte/switch'
  import { Tab, TabList, TabPanel, Tabs } from '@umstack/svelte/tabs'
  import ScreenFrame from '../ScreenFrame.svelte'
  import { focusAfterUpdate, tabFromEvent, type ScreenProps } from '../screen'
  import { changeSettings, discardSettings, hasUnsavedSettings, loadSettings, saveSettings, settingsTabs, settingsTexts, startSettings, type SettingsTab, type SettingsValues } from './settings'

  let { locale = 'en', headingLevel = 1, load = loadSettings }: ScreenProps<SettingsValues> = $props()

  let root = $state<HTMLElement>()
  let settings = $state.raw(startSettings())
  const texts = $derived(settingsTexts[locale])
  const values = $derived(settings.values)
  const unsaved = $derived(hasUnsavedSettings(settings))

  function change(part: Partial<SettingsValues>) {
    settings = changeSettings(settings, part)
  }
  function openTab(event: Event) {
    const tab = tabFromEvent(event)
    if (tab) settings = { ...settings, tab: tab as SettingsTab }
  }
</script>

<ScreenFrame {...texts} message={settings.message} {locale} {headingLevel} {load} onData={data => { settings = startSettings(data) }}>
  <form
    bind:this={root}
    class="screen-stack"
    novalidate
    onsubmit={event => {
      event.preventDefault()
      settings = saveSettings(settings, locale)
      focusAfterUpdate(() => root, 'input[aria-invalid="true"]')
    }}
  >
    <Tabs>
      <div role="presentation" onclick={openTab} onkeydown={openTab}>
        <TabList ariaLabel={texts.tabsLabel}>
          {#each settingsTabs as tab (tab)}<Tab tabId={tab} selected={settings.tab === tab}>{texts.tabs[tab]}</Tab>{/each}
        </TabList>
      </div>
      <TabPanel tabId="profile" hidden={settings.tab !== 'profile'}>
        <div class="screen-grid screen-grid-wide">
          <Input label={texts.name} name="name" autoComplete="name" clearable={false} errorMessage={settings.errors.name} bind:value={() => values.name, (name = '') => change({ name })} />
          <Input label={texts.email} name="email" type="email" autoComplete="email" clearable={false} errorMessage={settings.errors.email} bind:value={() => values.email, (email = '') => change({ email })} />
        </div>
      </TabPanel>
      <TabPanel tabId="region" hidden={settings.tab !== 'region'}>
        <div class="screen-grid screen-grid-wide">
          <Select label={texts.timeZone} options={texts.timeZones} value={values.timeZone} onSelectionChange={timeZone => change({ timeZone })} />
          <Select label={texts.weekStart} options={texts.weekStarts} value={values.weekStart} onSelectionChange={weekStart => change({ weekStart })} />
        </div>
      </TabPanel>
      <TabPanel tabId="privacy" hidden={settings.tab !== 'privacy'}>
        <div class="screen-stack">
          <Switch checked={values.showProfile} onValueChange={showProfile => change({ showProfile })}>{texts.showProfile}</Switch>
          <Switch checked={values.shareProgress} onValueChange={shareProgress => change({ shareProgress })}>{texts.shareProgress}</Switch>
        </div>
      </TabPanel>
    </Tabs>
    <div class="screen-row">
      <Button type="submit" color="primary">{texts.save}</Button>
      <Button variant="light" onclick={() => { settings = discardSettings(settings, locale) }}>{texts.discard}</Button>
      <Chip size="sm" variant="flat" color={unsaved ? 'warning' : 'default'}>{unsaved ? texts.dirty : texts.clean}</Chip>
    </div>
  </form>
</ScreenFrame>
