import { afterEach, describe, expect, it } from 'vitest'
import {
  chooseInSelect,
  fillField,
  pickDate,
  selectTab,
  toggleCheckbox,
  toggleSwitch,
} from '../src/testing.js'

export interface TestingHelpersHarness {
  container: HTMLElement
  getState: () => {
    selectedCity: string
    pickedDate: string
    activeTab: string
    agreed: boolean
    notifications: boolean
    title: string
  }
  flush: () => Promise<void>
  destroy: () => void | Promise<void>
}

export const TESTING_CITY_OPTIONS = [
  { value: 'kyiv', label: 'Київ' },
  { value: 'lviv', label: 'Львів' },
  { value: 'odesa', label: 'Одеса', disabled: true },
]

/**
 * The helpers of `@umstack/core/testing` on a page with Ukrainian texts, checked by what the application is told.
 * `testing-examples-contract.ts` covers every helper on the documented examples.
 */
export function testingHelpersContract(
  adapterName: string,
  mount: () => Promise<TestingHelpersHarness>,
) {
  describe(`${adapterName} @umstack/core/testing helpers`, () => {
    let app: TestingHelpersHarness | undefined

    afterEach(async () => {
      await app?.destroy()
      app = undefined
      document.body.replaceChildren()
    })

    it('reports to the application what a person chooses, picks, presses and types', async () => {
      app = await mount()
      const { container, flush, getState } = app
      await flush()

      expect(await chooseInSelect(container, 'Львів', { label: 'Місто', flush })).toBe('lviv')
      await expect(chooseInSelect(container, 'Одеса', { label: 'Місто', flush })).rejects.toThrow('Option "Одеса" is disabled.')
      expect(await pickDate(container, '2026-04-15', { label: 'Дата події', flush })).toBe('2026-04-15')
      expect((await selectTab(container, 'деталі', { flush }))?.hidden).toBe(false)
      expect(await toggleCheckbox(container, 'Погоджуюся з умовами', { checked: true, flush })).toBe(true)
      expect(await toggleSwitch(container, 'Сповіщення поштою', { checked: true, flush })).toBe(true)
      await fillField(container, "Зустріч пам'яті", { label: 'Назва події', flush })

      expect(getState()).toEqual({
        selectedCity: 'lviv',
        pickedDate: '2026-04-15',
        activeTab: 'details',
        agreed: true,
        notifications: true,
        title: "Зустріч пам'яті",
      })
    })
  })
}
