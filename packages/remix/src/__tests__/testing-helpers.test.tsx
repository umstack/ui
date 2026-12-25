import { createRoot } from '@remix-run/component'
import { TESTING_CITY_OPTIONS, testingHelpersContract } from '../../../core/test-support/testing-helpers-contract.js'
import { Select } from '../select.js'
import { Calendar } from '../calendar.js'
import { Tab, TabList, TabPanel, Tabs } from '../tabs.js'
import { Checkbox } from '../checkbox.js'
import { Switch } from '../switch.js'
import { Input } from '../input.js'

testingHelpersContract('remix', async () => {
  const container = document.createElement('div')
  document.body.append(container)
  const state = {
    selectedCity: '',
    pickedDate: '',
    activeTab: 'overview',
    agreed: false,
    notifications: false,
    title: '',
  }

  const root = createRoot(container)
  root.render(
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
      <Switch onValueChange={checked => { state.notifications = checked }}>Email alerts</Switch>
      <Input label="Event title" onValueChange={value => { state.title = value }} />
    </div>,
  )
  root.flush()

  return {
    container,
    getState: () => ({ ...state }),
    flush: async () => { await Promise.resolve(); root.flush() },
    destroy: () => root.dispose(),
  }
})
