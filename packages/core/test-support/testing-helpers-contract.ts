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
  { value: 'kyiv', label: 'Kyiv' },
  { value: 'lviv', label: 'Lviv' },
  { value: 'odesa', label: 'Odesa', disabled: true },
]

/**
 * Verifies that `@umstack/core/testing` helpers drive real components identically
 * across every umstack adapter (Web, React, Vue, Svelte, Solid, Angular, Remix).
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

    it('chooses an option in Select, picks a date, switches tabs, toggles controls, and fills text fields', async () => {
      app = await mount()
      await app.flush()

      const city = await chooseInSelect(app.container, 'Lviv', { label: 'City' })
      await app.flush()
      expect(city).toBe('lviv')
      expect(app.getState().selectedCity).toBe('lviv')

      await expect(chooseInSelect(app.container, 'Odesa', { label: 'City' })).rejects.toThrow(/disabled/i)

      const picked = await pickDate(app.container, '2026-04-15', { label: 'Event date', flush: app.flush })
      await app.flush()
      expect(picked).toBe('2026-04-15')
      expect(app.getState().pickedDate).toBe('2026-04-15')

      const panel = await selectTab(app.container, 'Details')
      await app.flush()
      expect(panel?.hidden).toBe(false)
      expect(app.getState().activeTab).toBe('details')

      const checked = await toggleCheckbox(app.container, 'Accept terms', { checked: true })
      await app.flush()
      expect(checked).toBe(true)
      expect(app.getState().agreed).toBe(true)

      const switched = await toggleSwitch(app.container, 'Email alerts', { checked: true })
      await app.flush()
      expect(switched).toBe(true)
      expect(app.getState().notifications).toBe(true)

      await fillField(app.container, 'Spring Summit', { label: 'Event title' })
      await app.flush()
      expect(app.getState().title).toBe('Spring Summit')
    })
  })
}
