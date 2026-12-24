import { describe, expect, it, vi } from 'vitest'
import { createToastQueue } from '../toast-queue.js'

describe('createToastQueue', () => {
  it('enforces maxVisible, promotes waiting items in FIFO order, and notifies subscribers with stable snapshots', () => {
    const queue = createToastQueue<string>({ maxVisible: 2 })
    const listener = vi.fn()
    const unsubscribe = queue.subscribe(listener)

    expect(queue.getServerSnapshot()).toEqual({ visible: [], queued: [] })
    const initialSnap = queue.getSnapshot()
    expect(queue.getSnapshot()).toBe(initialSnap)

    const closedFirst = vi.fn()
    const id1 = queue.add({ title: 'First', onClose: closedFirst })
    const id2 = queue.add({ title: 'Second', duration: 0, closeable: false })
    const id3 = queue.add({ title: 'Third', color: 'success' })

    expect(listener).toHaveBeenCalledTimes(3)
    const snap = queue.getSnapshot()
    expect(queue.getSnapshot()).toBe(snap)
    expect(snap.visible.map((t) => t.id)).toEqual([id1, id2])
    expect(snap.visible[0]!.duration).toBe(5000)
    expect(snap.visible[0]!.closeable).toBe(true)
    expect(snap.visible[1]!.duration).toBe(0)
    expect(snap.visible[1]!.closeable).toBe(false)
    expect(snap.queued.map((t) => t.id)).toEqual([id3])

    // Dismissing visible promotes the next queued item and fires onClose once.
    queue.dismiss(id1)
    queue.dismiss(id1)
    expect(closedFirst).toHaveBeenCalledOnce()
    expect(queue.getSnapshot().visible.map((t) => t.id)).toEqual([id2, id3])
    expect(queue.getSnapshot().queued).toEqual([])

    unsubscribe()
    queue.clear()
    expect(listener).toHaveBeenCalledTimes(4)
    expect(queue.getSnapshot().visible).toEqual([])
  })

  it('updates visible and queued toasts in place and bumps timerRevision when duration changes', () => {
    const queue = createToastQueue<string>({ maxVisible: 1 })
    const id1 = queue.add({ title: 'Visible' })
    const id2 = queue.add({ title: 'Waiting' })

    expect(queue.update('missing', { title: 'Nope' })).toBe(false)
    expect(queue.update(id1, { title: 'Updated visible', duration: 3000 })).toBe(true)
    expect(queue.update(id2, { title: 'Updated waiting', color: 'warning' })).toBe(true)

    expect(queue.getSnapshot().visible[0]!.title).toBe('Updated visible')
    expect(queue.getSnapshot().visible[0]!.duration).toBe(3000)
    expect(queue.getSnapshot().visible[0]!.timerRevision).toBe(1)
    expect(queue.getSnapshot().queued[0]!.title).toBe('Updated waiting')
    expect(queue.getSnapshot().queued[0]!.color).toBe('warning')
    expect(queue.getSnapshot().queued[0]!.timerRevision).toBe(0)
  })

  it('tracks promise lifecycle in place and preserves caller rejection', async () => {
    const queue = createToastQueue<string>()

    let resolveOk!: (value: string) => void
    const okPromise = new Promise<string>((resolve) => { resolveOk = resolve })
    const returnedOk = queue.promise(okPromise, {
      loading: { title: 'Saving...', description: 'Wait' },
      success: (name) => ({ title: `Saved ${name}` }),
      error: 'Failed',
    })

    expect(queue.getSnapshot().visible).toHaveLength(1)
    const loadingToast = queue.getSnapshot().visible[0]!
    expect(loadingToast.title).toBe('Saving...')
    expect(loadingToast.description).toBe('Wait')
    expect(loadingToast.duration).toBe(0)

    resolveOk('course')
    await expect(returnedOk).resolves.toBe('course')
    expect(queue.getSnapshot().visible).toHaveLength(1)
    expect(queue.getSnapshot().visible[0]!.id).toBe(loadingToast.id)
    expect(queue.getSnapshot().visible[0]!.title).toBe('Saved course')
    expect(queue.getSnapshot().visible[0]!.description).toBeUndefined()
    expect(queue.getSnapshot().visible[0]!.color).toBe('success')
    expect(queue.getSnapshot().visible[0]!.duration).toBe(5000)

    const boom = new Error('network failed')
    let rejectErr!: (reason: unknown) => void
    const errPromise = new Promise<string>((_, reject) => { rejectErr = reject })
    const returnedErr = queue.promise(errPromise, {
      loading: 'Deleting...',
      success: 'Deleted',
      error: (err) => `Error: ${(err as Error).message}`,
    })
    const errId = queue.getSnapshot().visible[1]!.id

    rejectErr(boom)
    await expect(returnedErr).rejects.toBe(boom)
    const updatedErr = queue.getSnapshot().visible.find((t) => t.id === errId)!
    expect(updatedErr.title).toBe('Error: network failed')
    expect(updatedErr.color).toBe('danger')
    expect(updatedErr.duration).toBe(5000)
  })

  it('treats React-element-shaped objects in promise options as content rather than option bags', async () => {
    const queue = createToastQueue<unknown>()
    const fakeElement = { $$typeof: Symbol.for('react.transitional.element'), type: 'span', props: { children: 'Loading' } }
    const p = Promise.resolve('ok')
    await queue.promise(p, {
      loading: fakeElement,
      success: fakeElement,
      error: fakeElement,
    })
    expect(queue.getSnapshot().visible[0]!.title).toBe(fakeElement)
  })
})
