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
          label="City"
          options={TESTING_CITY_OPTIONS}
          onSelectionChange={value => { state.selectedCity = value }}
        />
        <Calendar
          label="Event date"
          defaultFocusedValue="2026-03-01"
          onValueChange={value => { state.pickedDate = value }}
        />
        <Tabs defaultSelectedKey="overview" onSelectionChange={key => { state.activeTab = key }}>
          <TabList>
            <Tab id="overview">Overview</Tab>
            <Tab id="details">Details</Tab>
          </TabList>
          <TabPanel id="overview">Overview panel</TabPanel>
          <TabPanel id="details">Details panel</TabPanel>
        </Tabs>
        <Checkbox onValueChange={checked => { state.agreed = checked }}>Accept terms</Checkbox>
        <Switch onChange={event => { state.notifications = event.target.checked }}>Email alerts</Switch>
        <Input label="Event title" onValueChange={value => { state.title = value }} />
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
