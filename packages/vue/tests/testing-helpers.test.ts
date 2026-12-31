import { createApp, h, nextTick, ref } from 'vue'
import { TESTING_CITY_OPTIONS, testingHelpersContract } from '../../core/test-support/testing-helpers-contract.js'
import Select from '../src/Select.vue'
import Calendar from '../src/Calendar.vue'
import Tabs from '../src/Tabs.vue'
import TabList from '../src/TabList.vue'
import Tab from '../src/Tab.vue'
import TabPanel from '../src/TabPanel.vue'
import Checkbox from '../src/Checkbox.vue'
import Switch from '../src/Switch.vue'
import Input from '../src/Input.vue'

testingHelpersContract('vue', async () => {
  const container = document.createElement('div')
  document.body.append(container)
  const selectedCity = ref('')
  const pickedDate = ref('')
  const activeTab = ref('overview')
  const agreed = ref(false)
  const notifications = ref(false)
  const title = ref('')

  const app = createApp({
    render: () => h('div', [
      h(Select, {
        label: 'Місто',
        options: TESTING_CITY_OPTIONS,
        onSelectionChange: (value: string) => { selectedCity.value = value },
      }),
      h(Calendar, {
        label: 'Дата події',
        defaultFocusedValue: '2026-03-01',
        onValueChange: (value: string) => { pickedDate.value = value },
      }),
      h(Tabs, null, {
        default: () => [
          h(TabList, null, {
            default: () => [
              h(Tab, { tabId: 'overview', selected: activeTab.value === 'overview', onClick: () => { activeTab.value = 'overview' } }, () => 'Огляд'),
              h(Tab, { tabId: 'details', selected: activeTab.value === 'details', onClick: () => { activeTab.value = 'details' } }, () => 'Деталі'),
            ],
          }),
          h(TabPanel, { tabId: 'overview', hidden: activeTab.value !== 'overview' }, () => 'Панель огляду'),
          h(TabPanel, { tabId: 'details', hidden: activeTab.value !== 'details' }, () => 'Панель деталей'),
        ],
      }),
      h(Checkbox, {
        modelValue: agreed.value,
        'onUpdate:modelValue': (value: boolean) => { agreed.value = value },
      }, () => 'Погоджуюся з умовами'),
      h(Switch, {
        modelValue: notifications.value,
        'onUpdate:modelValue': (value: boolean) => { notifications.value = value },
      }, () => 'Сповіщення поштою'),
      h(Input, {
        label: 'Назва події',
        modelValue: title.value,
        'onUpdate:modelValue': (value: string | undefined) => { title.value = value ?? '' },
      }),
    ]),
  })
  app.mount(container)
  await nextTick()

  return {
    container,
    getState: () => ({
      selectedCity: selectedCity.value,
      pickedDate: pickedDate.value,
      activeTab: activeTab.value,
      agreed: agreed.value,
      notifications: notifications.value,
      title: title.value,
    }),
    flush: async () => { await Promise.resolve(); await nextTick() },
    destroy: () => app.unmount(),
  }
})
