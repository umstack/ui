import { describe, expect, it, vi } from 'vitest'
import { createOverlayQueue, type OverlayPriority } from '../overlay-queue.js'
import { forAll } from './property-test.js'

function setup() {
  const queue = createOverlayQueue()
  const opened: string[] = []
  const add = (id: string, priority?: OverlayPriority) => queue.enqueue({ id, priority, activate: () => opened.push(id) })
  const waiting = () => queue.getSnapshot().queued.map(entry => entry.id)
  return { queue, opened, add, waiting }
}

describe('createOverlayQueue', () => {
  it('lets one entry in and opens the others in the order they came', () => {
    const { queue, opened, add, waiting } = setup()
    const listener = vi.fn()
    const unsubscribe = queue.subscribe(listener)
    expect(['a', 'b', 'c'].map(id => add(id))).toEqual([true, false, false])
    expect(opened).toEqual(['a'])
    expect(waiting()).toEqual(['b', 'c'])
    expect(listener).toHaveBeenCalledTimes(3)

    queue.release('a')
    queue.release('b')
    expect(opened).toEqual(['a', 'b', 'c'])
    unsubscribe()
    queue.release('c')
    expect(queue.getSnapshot()).toEqual({ active: undefined, queued: [] })
    expect(listener).toHaveBeenCalledTimes(5)
  })

  it('puts high priority before normal and keeps the order within each', () => {
    const { add, waiting } = setup()
    add('open')
    add('n1')
    add('h1', 'high')
    add('n2')
    add('h2', 'high')
    expect(waiting()).toEqual(['h1', 'h2', 'n1', 'n2'])
  })

  it('moves a waiting entry when its priority changes, and only then', () => {
    const { add, waiting } = setup()
    add('open')
    add('a')
    add('b')
    add('c')
    add('b')
    expect(waiting()).toEqual(['a', 'b', 'c'])
    add('c', 'high')
    expect(waiting()).toEqual(['c', 'a', 'b'])
    add('c')
    expect(waiting()).toEqual(['a', 'b', 'c'])
  })

  it('opens an immediate entry over the current one, and nothing else until it is released', () => {
    const { queue, opened, add, waiting } = setup()
    add('form')
    add('news')
    expect(add('session', 'immediate')).toBe(true)
    expect(opened).toEqual(['form', 'session'])
    expect(waiting()).toEqual(['news'])

    queue.release('form')
    expect(opened).toEqual(['form', 'session'])
    queue.release('session')
    expect(opened).toEqual(['form', 'session', 'news'])
  })

  it('goes back to the covered entry without opening it again', () => {
    const { queue, opened, add } = setup()
    add('form')
    add('session', 'immediate')
    queue.release('session')
    expect(opened).toEqual(['form', 'session'])
    expect(queue.getSnapshot().active?.id).toBe('form')
    expect(add('form')).toBe(true)
  })

  it('lets a waiting entry in at once when it becomes immediate', () => {
    const { opened, add } = setup()
    add('form')
    add('session')
    expect(add('session', 'immediate')).toBe(true)
    expect(opened).toEqual(['form', 'session'])
  })

  it('does not open an entry that a listener released or replaced in the meantime', () => {
    const { queue, opened, add } = setup()
    add('a')
    add('b')
    add('c')
    const stop = queue.subscribe(() => { if (queue.isActive('b')) queue.release('b') })
    queue.release('a')
    expect(opened).toEqual(['a', 'c'])
    stop()

    queue.subscribe(() => { if (queue.isActive('d')) queue.release('d') })
    queue.release('c')
    expect(add('d')).toBe(false)
    expect(opened).toEqual(['a', 'c'])
    expect(queue.getSnapshot().active).toBeUndefined()
  })

  it('accepts new entries from a listener', () => {
    const { queue, opened, add } = setup()
    const stop = queue.subscribe(() => { stop(); add('late') })
    add('a')
    expect(opened).toEqual(['a'])
    queue.release('a')
    expect(opened).toEqual(['a', 'late'])
  })

  it('forgets everything on clear and tells the open entry', () => {
    const { queue, add } = setup()
    const deactivate = vi.fn()
    queue.enqueue({ id: 'open', deactivate })
    add('waiting')
    queue.clear()
    expect(deactivate).toHaveBeenCalledOnce()
    expect(queue.has('open')).toBe(false)
    expect(queue.has('waiting')).toBe(false)
  })

  it('opens and closes each dialog once, and never leaves one waiting behind nothing', () => {
    const ids = ['a', 'b', 'c', 'd']
    forAll('dialogs take turns', rng => Array.from({ length: 20 }, () => ({
      action: rng.pick(['enqueue', 'enqueue', 'release', 'clear'] as const),
      id: rng.pick(ids),
      priority: rng.pick(['normal', 'high', 'immediate'] as const),
      // A dialog may close itself at once, or open another one while it opens.
      onOpen: rng.pick(['stay', 'stay', 'release', 'enqueue'] as const),
      other: rng.pick(ids),
    })), steps => {
      const queue = createOverlayQueue()
      const shown = new Set<string>()
      const enqueue = (id: string, options: Partial<Parameters<typeof queue.enqueue>[0]>, onOpen?: () => void) => queue.enqueue({
        ...options,
        id,
        activate: () => {
          expect(shown.has(id), `${id} opened twice`).toBe(false)
          shown.add(id)
          onOpen?.()
        },
        deactivate: () => { expect(shown.delete(id), `${id} closed but was not open`).toBe(true) },
      })
      for (const { action, id, priority, onOpen, other } of steps) {
        if (action === 'clear') queue.clear()
        else if (action === 'release') queue.release(id)
        else enqueue(id, { priority }, () => {
          if (onOpen === 'release') queue.release(id)
          if (onOpen === 'enqueue') enqueue(other, {})
        })
        const { active, queued } = queue.getSnapshot()
        const waiting = queued.map(entry => entry.id)
        expect(active === undefined && waiting.length > 0, 'someone waits for nobody').toBe(false)
        expect(new Set(waiting).size).toBe(waiting.length)
        expect(waiting.filter(entry => shown.has(entry))).toEqual([])
        expect(active === undefined || shown.has(active.id), 'the active dialog is open').toBe(true)
        expect([...shown].filter(entry => !queue.has(entry))).toEqual([])
      }
    }, { iterations: 500 })
  })
})
