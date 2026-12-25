import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { hashConsentText } from '../src/consent-field.js'
import type { ConsentFieldOptions, ConsentRecord } from '../src/consent-field.js'

export interface ConsentFieldContractProps
  extends Omit<ConsentFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  onConsentChange?: (record: ConsentRecord) => void
}

export interface ConsentFieldHarness {
  update(props: ConsentFieldContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

export function consentFieldContract(
  name: string,
  mount: (host: HTMLElement, props: ConsentFieldContractProps) => ConsentFieldHarness | Promise<ConsentFieldHarness>,
) {
  describe(`${name} ConsentField`, () => {
    let host: HTMLElement
    let app: ConsentFieldHarness | undefined

    const start = async (props: ConsentFieldContractProps) => {
      app = await mount(host, props)
      await app.flush()
      return app
    }
    const settle = async () => {
      await app!.flush()
      await vi.advanceTimersByTimeAsync(0)
      await app!.flush()
    }
    const form = () => host.querySelector('form')!
    const checkbox = () => host.querySelector<HTMLInputElement>('.consent-field-input')!

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      host = document.createElement('div')
      document.body.append(host)
    })
    afterEach(async () => {
      await app?.destroy()
      app = undefined
      document.body.replaceChildren()
      vi.useRealTimers()
    })

    it('is never ticked in advance, submits version and SHA-256 hash when agreed, and unticks if text changes', async () => {
      const text = 'I agree to the university data processing policy.'
      const expectedHash = hashConsentText(text)
      const onConsentChange = vi.fn()
      const view = await start({ name: 'consent', text, version: '2026-09-v1', onConsentChange })

      expect(checkbox().checked).toBe(false)
      expect(form().checkValidity()).toBe(false)
      expect(new FormData(form()).get('consentVersion')).toBeNull()

      checkbox().click()
      await settle()
      expect(checkbox().checked).toBe(true)
      expect(form().checkValidity()).toBe(true)
      const data = new FormData(form())
      expect([data.get('consent'), data.get('consentVersion'), data.get('consentHash')])
        .toEqual(['agreed', '2026-09-v1', expectedHash])
      expect(onConsentChange).toHaveBeenCalledWith({ agreed: true, version: '2026-09-v1', hash: expectedHash })

      // Updating the consent text or version forces re-agreement
      await view.update({ name: 'consent', text: `${text} Updated.`, version: '2026-10-v2', onConsentChange })
      await settle()
      expect(checkbox().checked).toBe(false)
      expect(form().checkValidity()).toBe(false)

      // Agree again and verify reset unticks
      checkbox().click()
      await settle()
      expect(checkbox().checked).toBe(true)
      form().reset()
      await settle()
      expect(checkbox().checked).toBe(false)
    })

    it('tells the owner that a changed text took the consent back', async () => {
      const onConsentChange = vi.fn()
      const props: ConsentFieldContractProps = { name: 'consent', text: 'First\n  text', version: 'v1', onConsentChange }
      const view = await start(props)
      checkbox().click()
      await settle()
      await view.update({ ...props, text: 'Second text', version: 'v2' })
      await settle()
      expect(onConsentChange.mock.calls.map(([record]) => record)).toEqual([
        { agreed: true, version: 'v1', hash: hashConsentText('First\n  text') },
        { agreed: false, version: 'v2', hash: hashConsentText('Second text') },
      ])
      const data = new FormData(form())
      expect([data.get('consent'), data.get('consentVersion'), data.get('consentHash')]).toEqual([null, null, null])
      expect(host.querySelector('.consent-field-status')?.textContent).toContain('changed')
    })

    it('names the checkbox with exactly the hashed text, and does not block a read-only form', async () => {
      const text = 'Я погоджуюся:\n  1. на обробку даних'
      await start({ name: 'consent', text, version: 'v1', readOnly: true })
      expect(document.getElementById(checkbox().getAttribute('aria-labelledby')!)?.textContent).toBe(text)
      expect(form().checkValidity()).toBe(true)
    })
  })
}
