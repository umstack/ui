import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { deferred } from './support/deferred.js'
import { stubNativeDialog, type NativeDialogStub } from './support/native-dialog.js'
import { DialogController } from '../dialog.js'
import { createOverlayQueue } from '../overlay-queue.js'
import { SessionWarningController, type SessionWarningOptions } from '../session-warning.js'

let native: NativeDialogStub
const controllers: SessionWarningController[] = []

beforeEach(() => {
  native = stubNativeDialog()
  vi.useFakeTimers({ now: new Date('2026-12-25T10:00:00Z') })
})
afterEach(() => {
  for (const controller of controllers.splice(0)) controller.disconnect()
  document.body.replaceChildren()
  native.restore()
  vi.useRealTimers()
})

function mount(initial: Partial<SessionWarningOptions> = {}) {
  const root = document.createElement('div')
  document.body.append(root)
  let options: SessionWarningOptions = { open: true, remainingSeconds: 60, ...initial }
  const controller = new SessionWarningController(root, () => options)
  controllers.push(controller)
  controller.connect()
  const find = <T extends HTMLElement = HTMLButtonElement>(selector: string) => root.querySelector<T>(selector)!
  return {
    find,
    dialog: find<HTMLDialogElement>('dialog'),
    time: () => find('.session-warning-countdown').textContent,
    status: () => find('.session-warning-status').textContent,
    update(next: Partial<SessionWarningOptions>) { options = { ...options, ...next }; controller.sync() },
  }
}

describe('SessionWarningController', () => {
  it('opens above the dialog that is open now, and lets no other one in until it closes', () => {
    const queue = createOverlayQueue()
    const open = (id: string) => {
      const dialog = document.createElement('dialog')
      document.body.append(dialog)
      const controller = new DialogController(dialog, id)
      controller.update({ open: true, queue })
      return dialog
    }
    const form = open('form')
    const news = open('news')
    const { dialog, update } = mount({ queue })
    expect([form.open, news.open, dialog.open]).toEqual([true, false, true])
    expect(native.modals.at(-1)).toBe(dialog)
    update({ open: false })
    expect([form.open, news.open, dialog.open]).toEqual([true, false, false])
  })

  it('counts by the clock, so a computer that slept shows the right time', () => {
    const onExpire = vi.fn()
    const { time, find } = mount({ onExpire })
    expect(document.activeElement).toBe(find('.session-warning-stay'))
    vi.advanceTimersByTime(10_000)
    expect(time()).toBe('00:50')
    vi.setSystemTime(Date.now() + 45_000)
    document.dispatchEvent(new Event('visibilitychange'))
    expect(time()).toBe('00:05')
    vi.advanceTimersByTime(20_000)
    expect(time()).toBe('00:00')
    expect(onExpire).toHaveBeenCalledOnce()
  })

  it('speaks at 30 and 10 seconds even when it skips the exact second, and not every second', () => {
    const { find, status } = mount({ remainingSeconds: 45 })
    expect(find('.session-warning-countdown').closest('output, [aria-live], [role="status"]')).toBeNull()
    expect(status()).toBe('Session expires in 45 seconds')
    vi.advanceTimersByTime(5000)
    expect(status()).toBe('Session expires in 45 seconds')
    vi.setSystemTime(Date.now() + 12_000)
    vi.advanceTimersByTime(1000)
    expect(status()).toBe('Session expires in 27 seconds')
  })

  it('takes a new time from the server while it is open', () => {
    const onExpire = vi.fn()
    const { time, find, update } = mount({ remainingSeconds: 10, onExpire })
    vi.advanceTimersByTime(8000)
    update({ remainingSeconds: 90 })
    expect(time()).toBe('01:30')
    expect(find<HTMLProgressElement & HTMLButtonElement>('progress')).toMatchObject({ max: 90, value: 90 })
    vi.advanceTimersByTime(60_000)
    expect(onExpire).not.toHaveBeenCalled()
    update({ title: 'Still here?' })
    expect(time()).toBe('00:30')
    vi.advanceTimersByTime(30_000)
    expect(onExpire).toHaveBeenCalledOnce()
    update({ remainingSeconds: 5 })
    vi.advanceTimersByTime(5000)
    expect(onExpire).toHaveBeenCalledTimes(2)
  })

  it('says that staying signed in failed, and can try again', async () => {
    const attempts = [deferred(), deferred()]
    const onExtend = vi.fn(() => attempts[onExtend.mock.calls.length - 1]!.promise)
    const { find } = mount({ onExtend, failedLabel: 'Немає звʼязку' })
    const stay = find('.session-warning-stay')
    stay.click()
    stay.click()
    expect(onExtend).toHaveBeenCalledOnce()
    expect(document.activeElement).toBe(stay)
    expect(stay.getAttribute('aria-busy')).toBe('true')
    await attempts[0]!.reject()
    const error = find('.session-warning-error')
    expect(error.getAttribute('role')).toBe('alert')
    expect(error.textContent).toBe('Немає звʼязку')
    stay.click()
    expect(onExtend).toHaveBeenCalledTimes(2)
    expect(error.hidden).toBe(true)
  })

  it('does not end the session while the request to stay is still on its way', async () => {
    const extend = deferred()
    const onExpire = vi.fn()
    const { find, update } = mount({ remainingSeconds: 3, onExtend: () => extend.promise, onExpire })
    vi.advanceTimersByTime(2000)
    find('.session-warning-stay').click()
    vi.advanceTimersByTime(5000)
    await extend.resolve()
    update({ open: false })
    vi.advanceTimersByTime(5000)
    expect(onExpire).not.toHaveBeenCalled()
  })

  it('ends the session soon after the deadline when the request to stay never answers', () => {
    const onExpire = vi.fn()
    const { find } = mount({ remainingSeconds: 3, onExtend: () => new Promise<void>(() => {}), onExpire })
    find('.session-warning-stay').click()
    vi.advanceTimersByTime(12_000)
    expect(onExpire).not.toHaveBeenCalled()
    vi.advanceTimersByTime(2000)
    expect(onExpire).toHaveBeenCalledOnce()
  })

  it('does not wait after the deadline for an owner that stays busy', () => {
    const onExpire = vi.fn()
    mount({ remainingSeconds: 3, extending: true, onExpire })
    vi.advanceTimersByTime(14_000)
    expect(onExpire).toHaveBeenCalledOnce()
  })

  it('ends the session on time while signing out is still on its way', () => {
    const onExpire = vi.fn()
    const { find } = mount({ remainingSeconds: 3, onSignOut: () => new Promise<void>(() => {}), onExpire })
    find('.session-warning-signout').click()
    vi.advanceTimersByTime(3000)
    expect(onExpire).toHaveBeenCalledOnce()
  })

  it('keeps counting when signing out fails', async () => {
    const signOut = deferred()
    const onExpire = vi.fn()
    const { find } = mount({ remainingSeconds: 5, onSignOut: () => signOut.promise, onExpire })
    find('.session-warning-signout').click()
    await signOut.reject()
    vi.advanceTimersByTime(5000)
    expect(onExpire).toHaveBeenCalledOnce()
  })

  it('comes back when the browser closes it by force', async () => {
    const { dialog } = mount()
    dialog.close()
    await Promise.resolve()
    expect(dialog.open).toBe(true)
  })

  it('reads a time that is not a number as no time left', () => {
    const { time } = mount({ remainingSeconds: Number.NaN })
    expect(time()).toBe('00:00')
  })
})
