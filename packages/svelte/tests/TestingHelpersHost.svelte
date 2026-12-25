<script lang="ts">
  import type { SelectOption } from '@umstack/core'
  import Select from '../src/Select.svelte'
  import Calendar from '../src/Calendar.svelte'
  import Tabs from '../src/Tabs.svelte'
  import TabList from '../src/TabList.svelte'
  import Tab from '../src/Tab.svelte'
  import TabPanel from '../src/TabPanel.svelte'
  import Checkbox from '../src/Checkbox.svelte'
  import Switch from '../src/Switch.svelte'
  import Input from '../src/Input.svelte'

  interface StateBag {
    selectedCity: string
    pickedDate: string
    activeTab: string
    agreed: boolean
    notifications: boolean
    title: string
  }

  let { options, bag }: { options: SelectOption[]; bag: StateBag } = $props()
  let activeTab = $state('overview')
  let title = $state('')

  $effect(() => {
    bag.activeTab = activeTab
    bag.title = title
  })

  function onTabsClick(event: MouseEvent) {
    const tab = (event.target as Element | null)?.closest<HTMLElement>('[role="tab"]')
    const key = tab?.dataset.key
    if (key) activeTab = key
  }
</script>

<div>
  <Select
    label="Місто"
    {options}
    onSelectionChange={(value) => { bag.selectedCity = value }}
  />
  <Calendar
    label="Дата події"
    defaultFocusedValue="2026-03-01"
    onValueChange={(value) => { bag.pickedDate = value }}
  />
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div onclick={onTabsClick}>
    <Tabs>
      <TabList>
        <Tab tabId="overview" selected={activeTab === 'overview'}>Огляд</Tab>
        <Tab tabId="details" selected={activeTab === 'details'}>Деталі</Tab>
      </TabList>
      <TabPanel tabId="overview" hidden={activeTab !== 'overview'}>Панель огляду</TabPanel>
      <TabPanel tabId="details" hidden={activeTab !== 'details'}>Панель деталей</TabPanel>
    </Tabs>
  </div>
  <Checkbox onValueChange={(checked) => { bag.agreed = checked }}>Погоджуюся з умовами</Checkbox>
  <Switch onValueChange={(checked) => { bag.notifications = checked }}>Сповіщення поштою</Switch>
  <Input label="Назва події" bind:value={title} />
</div>
