/** @jsxImportSource react */
import { useRef, useState } from 'react'
import { Button } from '@umstack/react/button'
import { Chip } from '@umstack/react/chip'
import { Input } from '@umstack/react/input'
import { Select } from '@umstack/react/select'
import { Switch } from '@umstack/react/switch'
import { Tab, TabList, TabPanel, Tabs } from '@umstack/react/tabs'
import { ScreenFrame } from '../react-screen'
import { focusAfterUpdate, type ScreenProps } from '../screen'
import { changeSettings, discardSettings, hasUnsavedSettings, loadSettings, saveSettings, settingsTabs, settingsTexts, startSettings, type SettingsTab, type SettingsValues } from './settings'

export function SettingsScreen({ locale = 'en', headingLevel = 1, load = loadSettings }: ScreenProps<SettingsValues>) {
  const texts = settingsTexts[locale]
  const root = useRef<HTMLFormElement>(null)
  const [settings, setSettings] = useState(() => startSettings())
  const { values, errors } = settings
  const change = (part: Partial<SettingsValues>) => setSettings(current => changeSettings(current, part))
  const unsaved = hasUnsavedSettings(settings)

  return (
    <ScreenFrame {...texts} message={settings.message} locale={locale} headingLevel={headingLevel} load={load} onData={data => setSettings(startSettings(data))}>
      <form
        ref={root}
        className="screen-stack"
        noValidate
        onSubmit={event => {
          event.preventDefault()
          setSettings(saveSettings(settings, locale))
          focusAfterUpdate(() => root.current, 'input[aria-invalid="true"]')
        }}
      >
        <Tabs selectedKey={settings.tab} onSelectionChange={tab => setSettings({ ...settings, tab: tab as SettingsTab })}>
          <TabList ariaLabel={texts.tabsLabel}>
            {settingsTabs.map(tab => <Tab key={tab} id={tab}>{texts.tabs[tab]}</Tab>)}
          </TabList>
          <TabPanel id="profile">
            <div className="screen-grid screen-grid-wide">
              <Input label={texts.name} name="name" autocomplete="name" noClear value={values.name} errorMessage={errors.name} onValueChange={name => change({ name })} />
              <Input label={texts.email} name="email" type="email" autocomplete="email" noClear value={values.email} errorMessage={errors.email} onValueChange={email => change({ email })} />
            </div>
          </TabPanel>
          <TabPanel id="region">
            <div className="screen-grid screen-grid-wide">
              <Select label={texts.timeZone} options={texts.timeZones} value={values.timeZone} onSelectionChange={timeZone => change({ timeZone })} />
              <Select label={texts.weekStart} options={texts.weekStarts} value={values.weekStart} onSelectionChange={weekStart => change({ weekStart })} />
            </div>
          </TabPanel>
          <TabPanel id="privacy">
            <div className="screen-stack">
              <Switch checked={values.showProfile} onChange={event => change({ showProfile: event.currentTarget.checked })}>{texts.showProfile}</Switch>
              <Switch checked={values.shareProgress} onChange={event => change({ shareProgress: event.currentTarget.checked })}>{texts.shareProgress}</Switch>
            </div>
          </TabPanel>
        </Tabs>
        <div className="screen-row">
          <Button type="submit" color="primary">{texts.save}</Button>
          <Button variant="light" onClick={() => setSettings(discardSettings(settings, locale))}>{texts.discard}</Button>
          <Chip size="sm" variant="flat" color={unsaved ? 'warning' : 'default'}>{unsaved ? texts.dirty : texts.clean}</Chip>
        </div>
      </form>
    </ScreenFrame>
  )
}
