import { StrictMode, act } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { TESTING_CITY_OPTIONS, testingHelpersContract } from '../../core/test-support/testing-helpers-contract.js'
import { Select } from '../src/select.js'
import { Calendar } from '../src/calendar.js'
import { Tab, TabList, TabPanel, Tabs } from '../src/tabs.js'
import { Checkbox } from '../src/checkbox.js'
import { Switch } from '../src/switch.js'
import { Input } from '../src/input.js'

testingHelpersContract('react', async () => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const state = {
    selectedCity: '',
    pickedDate: '',
    activeTab: 'overview',
    agreed: false,
    notifications: false,
    title: '',
  }

  flushSync(() => root.render(
    <StrictMode>
      <div>
        <Select
          label="Місто"
          options={TESTING_CITY_OPTIONS}
          onSelectionChange={value => { state.selectedCity = value }}
        />
        <Calendar
          label="Дата події"
          defaultFocusedValue="2026-03-01"
          onValueChange={value => { state.pickedDate = value }}
        />
        <Tabs defaultSelectedKey="overview" onSelectionChange={key => { state.activeTab = key }}>
          <TabList>
            <Tab id="overview">Огляд</Tab>
            <Tab id="details">Деталі</Tab>
          </TabList>
          <TabPanel id="overview">Панель огляду</TabPanel>
          <TabPanel id="details">Панель деталей</TabPanel>
        </Tabs>
        <Checkbox onValueChange={checked => { state.agreed = checked }}>Погоджуюся з умовами</Checkbox>
        <Switch onChange={event => { state.notifications = event.target.checked }}>Сповіщення поштою</Switch>
        <Input label="Назва події" onValueChange={value => { state.title = value }} />
      </div>
    </StrictMode>,
  ))

  return {
    container,
    getState: () => ({ ...state }),
    flush: async () => { await act(async () => { await Promise.resolve() }) },
    destroy: () => flushSync(() => root.unmount()),
  }
})
