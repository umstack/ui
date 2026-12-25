import '../register.js'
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
    <um-select label="City" options='${JSON.stringify(TESTING_CITY_OPTIONS)}'></um-select>
    <um-calendar label="Event date" default-focused-value="2026-03-01"></um-calendar>
    <um-tabs default-selected-key="overview">
      <um-tab-list>
        <um-tab tab-id="overview">Overview</um-tab>
        <um-tab tab-id="details">Details</um-tab>
      </um-tab-list>
      <um-tab-panel tab-id="overview">Overview panel</um-tab-panel>
      <um-tab-panel tab-id="details">Details panel</um-tab-panel>
    </um-tabs>
    <um-checkbox>Accept terms</um-checkbox>
    <um-switch>Email alerts</um-switch>
    <um-input label="Event title"></um-input>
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
