/** @jsxImportSource @remix-run/component */
import { on, ref, type Handle } from '@remix-run/component'
import { Button } from '@umstack/remix/button'
import { Chip } from '@umstack/remix/chip'
import { Input } from '@umstack/remix/input'
import { Select } from '@umstack/remix/select'
import { Switch } from '@umstack/remix/switch'
import { Tab, TabList, TabPanel, Tabs } from '@umstack/remix/tabs'
import { ScreenFrame } from '../remix-screen'
import { focusAfterUpdate, type ScreenProps } from '../screen'
import { changeSettings, discardSettings, hasUnsavedSettings, loadSettings, saveSettings, settingsTabs, settingsTexts, startSettings, type SettingsState, type SettingsTab, type SettingsValues } from './settings'

export function SettingsScreen(handle: Handle<ScreenProps<SettingsValues>>) {
  let root: HTMLElement | undefined
  let settings = startSettings()
  const setSettings = (next: SettingsState) => {
    settings = next
    void handle.update()
  }
  const change = (part: Partial<SettingsValues>) => setSettings(changeSettings(settings, part))

  return () => {
    const { locale = 'en', headingLevel = 1, load = loadSettings } = handle.props
    const texts = settingsTexts[locale]
    const { values, errors } = settings
    const look = hasUnsavedSettings(settings) ? 'dirty' : 'clean'
    return (
      <ScreenFrame {...texts} message={settings.message} locale={locale} headingLevel={headingLevel} load={load} onData={(data: SettingsValues) => setSettings(startSettings(data))}>
        <form
          class="screen-stack"
          noValidate
          mix={[
            ref((node: HTMLElement) => { root = node }),
            on('submit', event => {
              event.preventDefault()
              setSettings(saveSettings(settings, locale))
              focusAfterUpdate(() => root, 'input[aria-invalid="true"]')
            }),
          ]}
        >
          <Tabs selectedKey={settings.tab} onSelectionChange={(tab: string) => setSettings({ ...settings, tab: tab as SettingsTab })}>
            <TabList ariaLabel={texts.tabsLabel}>
              {settingsTabs.map(tab => <Tab key={tab} id={tab}>{texts.tabs[tab]}</Tab>)}
            </TabList>
            <TabPanel id="profile">
              <div class="screen-grid screen-grid-wide">
                <Input setup={{ autoComplete: 'name', labelPlacement: 'outside', clearable: false }} label={texts.name} name="name" value={values.name} errorMessage={errors.name} onValueChange={(name: string) => change({ name })} />
                <Input setup={{ type: 'email', autoComplete: 'email', labelPlacement: 'outside', clearable: false }} label={texts.email} name="email" value={values.email} errorMessage={errors.email} onValueChange={(email: string) => change({ email })} />
              </div>
            </TabPanel>
            <TabPanel id="region">
              <div class="screen-grid screen-grid-wide">
                <Select setup={{ labelPlacement: 'outside' }} label={texts.timeZone} options={texts.timeZones} value={values.timeZone} onSelectionChange={(timeZone: string) => change({ timeZone })} />
                <Select setup={{ labelPlacement: 'outside' }} label={texts.weekStart} options={texts.weekStarts} value={values.weekStart} onSelectionChange={(weekStart: string) => change({ weekStart })} />
              </div>
            </TabPanel>
            <TabPanel id="privacy">
              <div class="screen-stack">
                <Switch checked={values.showProfile} onValueChange={(showProfile: boolean) => change({ showProfile })}>{texts.showProfile}</Switch>
                <Switch checked={values.shareProgress} onValueChange={(shareProgress: boolean) => change({ shareProgress })}>{texts.shareProgress}</Switch>
              </div>
            </TabPanel>
          </Tabs>
          <div class="screen-row">
            <Button setup={{ type: 'submit', color: 'primary' }}>{texts.save}</Button>
            <Button setup={{ variant: 'light' }} mix={on('click', () => setSettings(discardSettings(settings, locale)))}>{texts.discard}</Button>
            {/* Colours are read once, so a new state needs a new chip. */}
            <Chip key={look} setup={{ size: 'sm', variant: 'flat', color: look === 'dirty' ? 'warning' : 'default' }}>{texts[look]}</Chip>
          </div>
        </form>
      </ScreenFrame>
    )
  }
}
