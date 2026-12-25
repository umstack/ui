import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { stubNativeDialog, type NativeDialogStub } from './support/native-dialog.js'
import { CookieConsentController, readCookieConsent, type CookieConsentOptions } from '../cookie-consent.js'

let native: NativeDialogStub
let storageKey: string
let run = 0
const controllers: CookieConsentController[] = []

beforeEach(() => {
  native = stubNativeDialog()
  storageKey = `cookies-${++run}`
})
afterEach(() => {
  for (const controller of controllers.splice(0)) controller.disconnect()
  document.body.replaceChildren()
  vi.restoreAllMocks()
  localStorage.clear()
  native.restore()
})

function mount(initial: CookieConsentOptions = {}) {
  const root = document.createElement('div')
  document.body.append(root)
  let options = initial
  const controller = new CookieConsentController(root, () => options)
  controllers.push(controller)
  controller.connect()
  const find = <T extends HTMLElement = HTMLButtonElement>(selector: string) => root.querySelector<T>(selector)!
  return {
    root, find,
    dialog: find<HTMLDialogElement>('dialog'),
    box: (id: string) => find<HTMLInputElement>(`[data-cookie-category="${id}"]`),
    update(next: CookieConsentOptions = {}) { options = { ...options, ...next }; controller.sync() },
  }
}

describe('CookieConsentController', () => {
  it('chooses nothing before the person decides', () => {
    const onSave = vi.fn()
    const { dialog, find, box } = mount({ storageKey, onSave })
    expect(dialog.open).toBe(true)
    // No button has a head start: the window itself has focus.
    expect(document.activeElement).toBe(dialog)
    find('.cookie-consent-customize').click()
    expect(['essential', 'preferences', 'analytics', 'marketing'].map(id => box(id).checked)).toEqual([true, false, false, false])
    expect(box('essential').disabled).toBe(true)
    expect(onSave).not.toHaveBeenCalled()
    expect(readCookieConsent(storageKey)).toBeUndefined()
  })

  it.each([
    ['.cookie-consent-accept', 'accept-all', true],
    ['.cookie-consent-reject', 'reject-all', false],
  ] as const)('saves with one press of %s', (selector, choice, optional) => {
    const onSave = vi.fn()
    const { dialog, find } = mount({ storageKey, onSave })
    find(selector).click()
    const expected = { essential: true, preferences: optional, analytics: optional, marketing: optional }
    expect(onSave.mock.calls).toEqual([[expected, choice]])
    expect(readCookieConsent(storageKey)).toEqual(expected)
    expect(dialog.open).toBe(false)
    expect(mount({ storageKey }).dialog.open).toBe(false)
  })

  it('keeps switches that are not saved yet when the owner renders again, with focus', () => {
    const { find, box, update } = mount({ value: { analytics: false } })
    find('.cookie-consent-customize').click()
    box('analytics').focus()
    box('analytics').click()
    update({ value: { analytics: false } })
    expect(box('analytics').checked).toBe(true)
    expect(document.activeElement).toBe(box('analytics'))
    update({ value: { analytics: false, marketing: true } })
    expect([box('analytics').checked, box('marketing').checked]).toEqual([false, true])
  })

  it('lets people change the choice later, from what they chose before', () => {
    const onSave = vi.fn()
    const { find, box, update, dialog } = mount({ storageKey, onSave })
    find('.cookie-consent-accept').click()
    update({ open: true })
    expect(dialog.open).toBe(true)
    find('.cookie-consent-customize').click()
    expect(box('analytics').checked).toBe(true)
    box('analytics').click()
    find('.cookie-consent-save').click()
    expect(onSave).toHaveBeenLastCalledWith({ essential: true, preferences: true, analytics: false, marketing: true }, 'custom')
  })

  it('asks again when a new kind of cookie was added after the choice', () => {
    mount({ storageKey }).find('.cookie-consent-accept').click()
    const categories = [{ id: 'essential', label: 'Essential', required: true }, { id: 'analytics', label: 'Analytics' }, { id: 'video', label: 'Video' }]
    const { dialog, find, box } = mount({ storageKey, categories })
    expect(dialog.open).toBe(true)
    find('.cookie-consent-customize').click()
    expect(box('video').checked).toBe(false)
  })

  it.each(['{broken', '[]', '"yes"', '{"analytics":"yes"}'])('asks again when the stored value is %s', stored => {
    localStorage.setItem(storageKey, stored)
    expect(mount({ storageKey }).dialog.open).toBe(true)
  })

  it('works when the browser blocks storage', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => { throw new DOMException('blocked', 'SecurityError') })
    const onSave = vi.fn()
    const { dialog, find } = mount({ storageKey, onSave })
    expect(dialog.open).toBe(true)
    find('.cookie-consent-reject').click()
    expect(onSave).toHaveBeenCalledOnce()
    expect(dialog.open).toBe(false)
  })

  it('shows a link to the policy and refuses an unsafe address', () => {
    const { find, update } = mount({ policyHref: '/privacy', policyLabel: 'Політика' })
    const link = () => find<HTMLAnchorElement>('.cookie-consent-policy')
    expect(link().getAttribute('href')).toBe('/privacy')
    expect(link().textContent).toBe('Політика')
    // eslint-disable-next-line no-script-url
    update({ policyHref: 'javascript:alert(1)' })
    expect(link().hidden).toBe(true)
    expect(link().hasAttribute('href')).toBe(false)
  })
})
