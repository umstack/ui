import { expect, it } from 'vitest'
import '../register.js'
import { pickDate } from '../../../core/src/testing.js'
import { TESTING_CITY_OPTIONS, testingHelpersContract } from '../../../core/test-support/testing-helpers-contract.js'

testingHelpersContract('web', async () => {
  const container = document.createElement('div')
  const state = {
    selectedCity: '',
    pickedDate: '',
    activeTab: 'overview',
    agreed: false,
    notifications: false,
    title: '',
  }

  container.innerHTML = `
    <um-select label="Місто" options='${JSON.stringify(TESTING_CITY_OPTIONS)}'></um-select>
    <um-calendar label="Дата події" focused-value="2026-03-01"></um-calendar>
    <um-tabs default-selected-key="overview">
      <um-tab-list>
        <um-tab tab-id="overview">Огляд</um-tab>
        <um-tab tab-id="details">Деталі</um-tab>
      </um-tab-list>
      <um-tab-panel tab-id="overview">Панель огляду</um-tab-panel>
      <um-tab-panel tab-id="details">Панель деталей</um-tab-panel>
    </um-tabs>
    <um-checkbox>Погоджуюся з умовами</um-checkbox>
    <um-switch>Сповіщення поштою</um-switch>
    <um-input label="Назва події"></um-input>
  `
  document.body.append(container)

  container.querySelector('um-select')!.addEventListener('um-selection-change', event => {
    state.selectedCity = (event as CustomEvent<{ value: string }>).detail.value
  })
  container.querySelector('um-calendar')!.addEventListener('um-value-change', event => {
    state.pickedDate = (event as CustomEvent<{ value: string }>).detail.value
  })
  container.querySelector('um-tabs')!.addEventListener('selection-change', event => {
    state.activeTab = (event as CustomEvent<{ key: string }>).detail.key
  })
  container.querySelector('um-checkbox')!.addEventListener('change', event => {
    state.agreed = Boolean((event.target as HTMLInputElement).checked)
  })
  container.querySelector('um-switch')!.addEventListener('change', event => {
    state.notifications = Boolean((event.target as HTMLInputElement).checked)
  })
  container.querySelector('um-input')!.addEventListener('input', event => {
    state.title = (event.target as HTMLInputElement).value
  })

  return {
    container,
    getState: () => ({ ...state }),
    flush: async () => { await Promise.resolve(); await Promise.resolve() },
    destroy: () => container.remove(),
  }
})

it('goes to a far year with the year field of the calendar, also when it counts years in another era', async () => {
  const container = document.createElement('div')
  container.innerHTML = '<um-calendar label="Дата народження" calendar="buddhist" show-month-and-year-pickers focused-value="2026-03-01"></um-calendar>'
  document.body.append(container)
  await pickDate(container, '1984-02-29', { maxMonthSteps: 1 })
  expect(container.querySelector('um-calendar')!.getAttribute('value') ?? container.querySelector<HTMLElement>('[data-selected="true"]')!.dataset.date).toBe('1984-02-29')
  container.remove()
})
