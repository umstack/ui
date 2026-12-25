import { focusAfterUpdate, type ScreenProps } from '../screen'
import { button, mountScreenFrame, node, onDetail, setAttributes, setFieldValue } from '../web-screen'
import { changeSettings, discardSettings, hasUnsavedSettings, loadSettings, saveSettings, settingsTabs, settingsTexts, startSettings, type SettingsState, type SettingsTab, type SettingsValues } from './settings'

type Toggle = HTMLElement & { checked: boolean }

/** Draws the screen into `host`. Returns a function that removes it. */
export function mountSettingsScreen(host: HTMLElement, { locale = 'en', headingLevel = 1, load = loadSettings }: ScreenProps<SettingsValues> = {}): () => void {
  const texts = settingsTexts[locale]
  const frame = mountScreenFrame(host, {
    ...texts,
    locale,
    headingLevel,
    load,
    content: data => {
      let settings = startSettings(data)
      const change = (part: Partial<SettingsValues>) => show(changeSettings(settings, part))
      const input = (name: 'name' | 'email', type: string) => {
        const field = node('um-input', { label: texts[name], name, type, autocomplete: name, clearable: 'false', value: data[name] })
        onDetail<{ value: string }>(field, 'um-value-change', ({ value }) => change({ [name]: value }))
        return field
      }
      const select = (name: 'timeZone' | 'weekStart', options: object[]) => {
        const field = node('um-select', { label: texts[name], options: JSON.stringify(options), value: data[name] })
        onDetail<{ value: string }>(field, 'um-selection-change', ({ value }) => change({ [name]: value }))
        return field
      }
      const toggle = (name: 'showProfile' | 'shareProgress') => {
        const field = node<Toggle>('um-switch', { checked: data[name] }, texts[name])
        onDetail<{ checked: boolean }>(field, 'um-change', ({ checked }) => change({ [name]: checked }))
        return field
      }
      const inputs = { name: input('name', 'text'), email: input('email', 'email') }
      const selects = { timeZone: select('timeZone', texts.timeZones), weekStart: select('weekStart', texts.weekStarts) }
      const toggles = { showProfile: toggle('showProfile'), shareProgress: toggle('shareProgress') }
      const status = node('span')

      const show = (next: SettingsState) => {
        settings = next
        const { values, errors } = settings
        const unsaved = hasUnsavedSettings(settings)
        frame.setMessage(settings.message)
        for (const name of ['name', 'email'] as const) {
          setAttributes(inputs[name], { 'error-message': errors[name] })
          setFieldValue(inputs[name], values[name])
        }
        for (const name of ['timeZone', 'weekStart'] as const) setAttributes(selects[name], { value: values[name] })
        for (const name of ['showProfile', 'shareProgress'] as const) toggles[name].checked = values[name]
        setAttributes(tabs, { 'selected-key': settings.tab })
        status.replaceChildren(node('um-chip', { size: 'sm', variant: 'flat', color: unsaved ? 'warning' : 'default' }, unsaved ? texts.dirty : texts.clean))
      }

      const tabs = node('um-tabs', { 'selected-key': settings.tab },
        node('um-tab-list', { 'aria-label': texts.tabsLabel }, ...settingsTabs.map(tab => node('um-tab', { 'tab-id': tab }, texts.tabs[tab]))),
        node('um-tab-panel', { 'tab-id': 'profile' }, node('div', { class: 'screen-grid screen-grid-wide' }, inputs.name, inputs.email)),
        node('um-tab-panel', { 'tab-id': 'region' }, node('div', { class: 'screen-grid screen-grid-wide' }, selects.timeZone, selects.weekStart)),
        node('um-tab-panel', { 'tab-id': 'privacy' }, node('div', { class: 'screen-stack' }, toggles.showProfile, toggles.shareProgress)))
      onDetail<{ key: SettingsTab }>(tabs, 'selection-change', ({ key }) => show({ ...settings, tab: key }))

      const form = node('form', { class: 'screen-stack', novalidate: true },
        tabs,
        node('div', { class: 'screen-row' },
          button(texts.save, { type: 'submit', color: 'primary' }),
          button(texts.discard, { variant: 'light' }, () => show(discardSettings(settings, locale))),
          status))
      form.addEventListener('submit', event => {
        event.preventDefault()
        show(saveSettings(settings, locale))
        focusAfterUpdate(() => form, 'input[aria-invalid="true"]')
      })
      show(settings)
      return [form]
    },
  })
  return frame.remove
}
