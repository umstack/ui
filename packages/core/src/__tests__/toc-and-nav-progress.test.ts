// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  clampNavigationProgress,
  flattenTocItems,
  NavigationProgressController,
  nextTrickleValue,
  resolveActiveTocId,
  TableOfContentsController,
} from '../index.js'

afterEach(() => {
  vi.useRealTimers()
  document.body.replaceChildren()
})

describe('TableOfContents core', () => {
  it('flattens nested items and clamps visual depth to 3', () => {
    const flat = flattenTocItems([
      {
        id: 'intro',
        label: 'Вступ',
        children: [
          {
            id: 'goals',
            label: 'Цілі',
            children: [{ id: 'details', label: 'Деталі', children: [{ id: 'deep', label: 'Глибше', children: [{ id: 'deeper', label: 'Ще' }] }] }],
          },
        ],
      },
    ])
    expect(flat.map(i => [i.id, i.depth])).toEqual([
      ['intro', 0],
      ['goals', 1],
      ['details', 2],
      ['deep', 3],
      ['deeper', 3],
    ])
  })

  it('resolves active section from bounding positions and tracks scroll/hashchange', () => {
    expect(resolveActiveTocId([], 96)).toBeUndefined()
    expect(resolveActiveTocId([{ id: 'a', top: 200 }, { id: 'b', top: 500 }], 96)).toBe('a')
    expect(resolveActiveTocId([{ id: 'a', top: -120 }, { id: 'b', top: 40 }, { id: 'c', top: 300 }], 96)).toBe('b')

    const s1 = document.createElement('section')
    s1.id = 'sec-1'
    s1.getBoundingClientRect = () => ({ top: -100 } as DOMRect)
    const s2 = document.createElement('section')
    s2.id = 'sec-2'
    s2.getBoundingClientRect = () => ({ top: 20 } as DOMRect)
    document.body.append(s1, s2)

    const active = vi.fn()
    const items = flattenTocItems([{ id: 'sec-1', label: 'One' }, { id: 'sec-2', label: 'Two' }])
    const controller = new TableOfContentsController({
      getItems: () => items,
      getOffset: () => 96,
      onActive: active,
    })
    controller.connect()
    window.dispatchEvent(new Event('scroll'))
    expect(active).toHaveBeenCalledWith('sec-2')
    controller.disconnect()
  })
})

describe('NavigationProgress core', () => {
  it('clamps values and trickles monotonically up to 92', () => {
    expect(clampNavigationProgress(-5)).toBe(0)
    expect(clampNavigationProgress(140)).toBe(100)
    expect(clampNavigationProgress(Number.NaN)).toBe(0)
    let value = 15
    for (let i = 0; i < 30; i++) value = nextTrickleValue(value)
    expect(value).toBe(92)
  })

  it('integrates with the Navigation API, respects delay to avoid flashing, and cleans up on disconnect', () => {
    vi.useFakeTimers()
    const navTarget = new EventTarget()
    const updates: Array<{ visible: boolean; active: boolean; value: number }> = []
    const controller = new NavigationProgressController(
      { useNavigationApi: true, navigation: navTarget, delay: 120 },
      snapshot => updates.push(snapshot),
    )
    controller.connect()

    // Instant navigation finishing before delay must never show the bar
    navTarget.dispatchEvent(new Event('navigate'))
    vi.advanceTimersByTime(50)
    expect(controller.snapshot.visible).toBe(false)
    navTarget.dispatchEvent(new Event('navigatesuccess'))
    expect(controller.snapshot.visible).toBe(false)

    // Download requests and hash-only jumps are ignored
    const dl = Object.assign(new Event('navigate'), { downloadRequest: 'report.pdf' })
    navTarget.dispatchEvent(dl)
    vi.advanceTimersByTime(200)
    expect(controller.snapshot.visible).toBe(false)

    const hashOnly = Object.assign(new Event('navigate'), { hashChange: true })
    navTarget.dispatchEvent(hashOnly)
    vi.advanceTimersByTime(200)
    expect(controller.snapshot.visible).toBe(false)

    // Real slower navigation shows, trickles, completes to 100, then hides
    navTarget.dispatchEvent(new Event('navigate'))
    vi.advanceTimersByTime(120)
    expect(controller.snapshot.visible).toBe(true)
    expect(controller.snapshot.value).toBe(15)

    vi.advanceTimersByTime(400)
    expect(controller.snapshot.value).toBeGreaterThan(15)

    navTarget.dispatchEvent(new Event('navigatesuccess'))
    expect(controller.snapshot.value).toBe(100)
    expect(controller.snapshot.visible).toBe(true)

    vi.advanceTimersByTime(200)
    expect(controller.snapshot.visible).toBe(false)
    expect(controller.snapshot.value).toBe(0)

    // Disconnecting removes listeners
    controller.disconnect()
    navTarget.dispatchEvent(new Event('navigate'))
    vi.advanceTimersByTime(300)
    expect(controller.snapshot.visible).toBe(false)
  })
})
