/** @jsxImportSource @solidjs/web */
import { createSignal, For } from 'solid-js'
import { Button } from '@umstack/solid/button'
import { Chip } from '@umstack/solid/chip'
import { Input } from '@umstack/solid/input'
import { Select } from '@umstack/solid/select'
import { Switch } from '@umstack/solid/switch'
import { Tab, TabList, TabPanel, Tabs } from '@umstack/solid/tabs'
import { ScreenFrame } from '../solid-screen'
import { focusAfterUpdate, type ScreenProps } from '../screen'
import { changeSettings, discardSettings, hasUnsavedSettings, loadSettings, saveSettings, settingsTabs, settingsTexts, startSettings, type SettingsTab, type SettingsValues } from './settings'

export function SettingsScreen(props: ScreenProps<SettingsValues>) {
  const locale = () => props.locale ?? 'en'
  const texts = () => settingsTexts[locale()]
  let root: HTMLFormElement | undefined
  const [settings, setSettings] = createSignal(startSettings())
  const values = () => settings().values
  const change = (part: Partial<SettingsValues>) => setSettings(current => changeSettings(current, part))
  const unsaved = () => hasUnsavedSettings(settings())

  return (
    <ScreenFrame {...texts()} message={settings().message} locale={locale()} headingLevel={props.headingLevel ?? 1} load={props.load ?? loadSettings} onData={data => setSettings(startSettings(data))}>
      <form
        ref={root}
        class="screen-stack"
        novalidate
        onSubmit={event => {
          event.preventDefault()
          setSettings(saveSettings(settings(), locale()))
          focusAfterUpdate(() => root, 'input[aria-invalid="true"]')
        }}
      >
        <Tabs selectedKey={settings().tab} onSelectionChange={tab => setSettings({ ...settings(), tab: tab as SettingsTab })}>
          <TabList ariaLabel={texts().tabsLabel}>
            <For each={settingsTabs}>{tab => <Tab id={tab}>{texts().tabs[tab]}</Tab>}</For>
          </TabList>
          <TabPanel id="profile">
            <div class="screen-grid screen-grid-wide">
              <Input label={texts().name} name="name" autocomplete="name" clearable={false} value={values().name} errorMessage={settings().errors.name} onValueChange={name => change({ name })} />
              <Input label={texts().email} name="email" type="email" autocomplete="email" clearable={false} value={values().email} errorMessage={settings().errors.email} onValueChange={email => change({ email })} />
            </div>
          </TabPanel>
          <TabPanel id="region">
            <div class="screen-grid screen-grid-wide">
              <Select label={texts().timeZone} options={texts().timeZones} value={values().timeZone} onSelectionChange={timeZone => change({ timeZone })} />
              <Select label={texts().weekStart} options={texts().weekStarts} value={values().weekStart} onSelectionChange={weekStart => change({ weekStart })} />
            </div>
          </TabPanel>
          <TabPanel id="privacy">
            <div class="screen-stack">
              <Switch checked={values().showProfile} onChange={event => change({ showProfile: event.currentTarget.checked })}>{texts().showProfile}</Switch>
              <Switch checked={values().shareProgress} onChange={event => change({ shareProgress: event.currentTarget.checked })}>{texts().shareProgress}</Switch>
            </div>
          </TabPanel>
        </Tabs>
        <div class="screen-row">
          <Button type="submit" color="primary">{texts().save}</Button>
          <Button variant="light" onClick={() => setSettings(discardSettings(settings(), locale()))}>{texts().discard}</Button>
          <Chip size="sm" variant="flat" color={unsaved() ? 'warning' : 'default'}>{unsaved() ? texts().dirty : texts().clean}</Chip>
        </div>
      </form>
    </ScreenFrame>
  )
}
