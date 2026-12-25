// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NavigationProgressController, type NavigationProgressOptions } from '../index.js'

let controller: NavigationProgressController | undefined

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => {
  controller?.disconnect()
  controller = undefined
  vi.useRealTimers()
})

function mount(options: NavigationProgressOptions = {}) {
  const navigation = new EventTarget()
  const seen: boolean[] = []
  const all = { navigation, delay: 100, ...options }
  controller = new NavigationProgressController(all, snapshot => seen.push(snapshot.visible))
  controller.connect()
  const fire = (type: string, detail: object = {}) => navigation.dispatchEvent(Object.assign(new Event(type), detail))
  return { controller, fire, seen, update: (next: NavigationProgressOptions) => controller!.update({ ...all, ...next }) }
}

const sameDocument = { destination: { url: 'https://example.com/a', sameDocument: true } }
const otherDocument = { destination: { url: 'https://example.com/b', sameDocument: false } }

describe('NavigationProgress with the Navigation API', () => {
  it('keeps running after the address changes, until the page itself is ready', () => {
    const { controller, fire } = mount()
    fire('navigate', otherDocument)
    vi.advanceTimersByTime(100)
    fire('currententrychange')
    vi.advanceTimersByTime(30_000)
    expect(controller.snapshot).toMatchObject({ visible: true, active: true })
    fire('navigatesuccess')
    vi.advanceTimersByTime(200)
    expect(controller.snapshot.visible).toBe(false)
  })

  it.each([
    ['a download link without a file name', { downloadRequest: '' }],
    ['a mail link', { downloadRequest: null, destination: { url: 'mailto:help@example.com', sameDocument: false } }],
  ])('ignores %s, which never opens a page', (_name, detail) => {
    const { controller, fire } = mount()
    fire('navigate', detail)
    vi.advanceTimersByTime(1_000)
    expect(controller.snapshot).toMatchObject({ visible: false, active: false })
  })

  it('shows an ordinary navigation, whose download request is null', () => {
    const { controller, fire } = mount()
    fire('navigate', { downloadRequest: null, ...sameDocument })
    vi.advanceTimersByTime(100)
    expect(controller.snapshot.visible).toBe(true)
  })

  it('gives up when a full page load never replaces the page', () => {
    const { controller, fire } = mount()
    fire('navigate', otherDocument)
    vi.advanceTimersByTime(9_000)
    expect(controller.snapshot.visible).toBe(true)
    vi.advanceTimersByTime(2_000)
    expect(controller.snapshot.visible).toBe(false)
  })

  it('does not blink when a second navigation replaces the first', () => {
    const { controller, fire, seen } = mount()
    fire('navigate', sameDocument)
    vi.advanceTimersByTime(700)
    const reached = controller.snapshot.value
    fire('navigateerror')
    fire('navigate', sameDocument)
    vi.advanceTimersByTime(300)
    expect(seen.slice(seen.indexOf(true))).not.toContain(false)
    expect(controller.snapshot.active).toBe(true)
    expect(controller.snapshot.value).toBeGreaterThanOrEqual(reached)
    expect(controller.snapshot.value).toBeLessThan(100)
  })

  it('ends after a failed navigation', () => {
    const { controller, fire } = mount()
    fire('navigate', sameDocument)
    vi.advanceTimersByTime(100)
    fire('navigateerror')
    vi.advanceTimersByTime(200)
    expect(controller.snapshot.visible).toBe(false)
  })

  it('is hidden when the browser brings the page back from its cache', () => {
    const { controller, fire } = mount()
    fire('navigate', otherDocument)
    vi.advanceTimersByTime(100)
    window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }))
    expect(controller.snapshot.visible).toBe(false)
  })

  it('is not stopped by an unrelated update of its owner', () => {
    const { controller, fire, update } = mount({ active: false })
    fire('navigate', sameDocument)
    vi.advanceTimersByTime(100)
    update({ active: false, label: 'Loading' })
    expect(controller.snapshot.active).toBe(true)
  })

  it('forgets a running navigation when it is removed from the page', () => {
    const { controller, fire } = mount()
    fire('navigate', sameDocument)
    vi.advanceTimersByTime(100)
    controller.disconnect()
    expect(controller.snapshot).toEqual({ visible: false, active: false, value: 0 })
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('NavigationProgress without the Navigation API', () => {
  it('does nothing by itself in a browser that lacks it', () => {
    const { controller } = mount({ navigation: null })
    vi.advanceTimersByTime(1_000)
    expect(controller.snapshot.visible).toBe(false)
  })

  it('waits before it shows a page that starts out loading, then moves', () => {
    const { controller } = mount({ navigation: null, active: true })
    expect(controller.snapshot.visible).toBe(false)
    vi.advanceTimersByTime(100)
    const first = controller.snapshot
    expect(first.visible).toBe(true)
    vi.advanceTimersByTime(600)
    expect(controller.snapshot.value).toBeGreaterThan(first.value)
  })

  it('hides after the owner reports 100 percent', () => {
    const { controller, update } = mount({ navigation: null, value: 60 })
    update({ value: 100 })
    expect(controller.snapshot).toMatchObject({ visible: true, value: 100 })
    vi.advanceTimersByTime(200)
    expect(controller.snapshot.visible).toBe(false)
  })

  it('finishes when the owner stops passing a value', () => {
    const { controller, update } = mount({ navigation: null, value: 60 })
    update({ value: undefined })
    vi.advanceTimersByTime(200)
    expect(controller.snapshot.visible).toBe(false)
  })

  it('stops its timer while it waits near the end', () => {
    mount({ navigation: null, active: true })
    vi.advanceTimersByTime(20_000)
    expect(controller!.snapshot.value).toBe(92)
    expect(vi.getTimerCount()).toBe(0)
  })
})
