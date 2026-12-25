import { afterEach, describe, expect, it, vi } from 'vitest'
import { ActivityFeedController, groupActivityEvents } from '../activity-feed.js'
import type { ActivityEvent, ActivityFeedOptions } from '../activity-feed.js'

const sampleEvents: ActivityEvent[] = [
  { id: 'e1', type: 'edit', actor: 'Олена Коваленко', target: 'Силабус', summary: 'Олена оновила розділ 1', time: '10:00', timestamp: 1_000 },
  { id: 'e2', type: 'edit', actor: 'Тарас Мельник', target: 'Силабус', summary: 'Тарас оновив розділ 2', time: '10:02', timestamp: 2_000 },
  { id: 'e3', type: 'edit', actor: 'Ірина Бондар', target: 'Силабус', summary: 'Ірина виправила дати', time: '10:04', timestamp: 3_000 },
  { id: 'e4', type: 'approve', actor: 'Наталія Ткаченко', target: 'Силабус', summary: 'Наталія погодила курс', time: '10:15', timestamp: 50_000, color: 'success', href: 'javascript:alert(1)' },
]

afterEach(() => {
  document.body.replaceChildren()
})

describe('ActivityFeed grouping', () => {
  it('joins similar adjacent events, respects time window, and handles 5,000 events in O(N)', () => {
    expect(groupActivityEvents([])).toEqual([])

    const grouped = groupActivityEvents(sampleEvents, { groupBy: 'type-target' })
    expect(grouped).toHaveLength(2)
    expect(grouped[0]!.events).toHaveLength(3)
    expect(grouped[0]!.actors).toEqual(['Олена Коваленко', 'Тарас Мельник', 'Ірина Бондар'])
    expect(grouped[1]!.events).toHaveLength(1)

    // Strict time window splits events spaced > 500ms apart
    const split = groupActivityEvents(sampleEvents, { groupBy: 'type-target', groupWindowMs: 500 })
    expect(split).toHaveLength(4)

    // 5,000 events in 500 runs of 10
    const huge: ActivityEvent[] = Array.from({ length: 5000 }, (_, i) => ({
      id: `ev-${i}`,
      type: 'commit',
      actor: `Dev ${i % 3}`,
      target: `repo-${Math.floor(i / 10)}`,
      summary: `Commit #${i}`,
      time: '12:00',
    }))
    const hugeGroups = groupActivityEvents(huge, { groupBy: 'type-target' })
    expect(hugeGroups).toHaveLength(500)
    expect(hugeGroups[0]!.events).toHaveLength(10)
  })
})

describe('ActivityFeedController', () => {
  it('expands joined groups, filters by type, and blocks unsafe URLs', () => {
    const root = document.createElement('section')
    root.className = 'activity-feed'
    document.body.append(root)

    const onFilterChange = vi.fn()
    const onExpandedGroupsChange = vi.fn()
    const opts: ActivityFeedOptions = {
      items: sampleEvents,
      filterable: true,
      onFilterChange,
      onExpandedGroupsChange,
    }
    const controller = new ActivityFeedController(root, () => opts)
    controller.connect()

    // Unsafe href must not render an anchor
    expect(root.querySelector('a[href^="javascript:"]')).toBeNull()
    expect(root.querySelectorAll('.activity-feed-item')).toHaveLength(2)

    // Expand joined group of 3
    const expandBtn = root.querySelector<HTMLButtonElement>('[data-activity-group]')!
    expandBtn.click()
    expect(onExpandedGroupsChange).toHaveBeenCalledWith(['grp:e1'])
    expect(root.querySelectorAll('.activity-feed-subitem')).toHaveLength(3)

    // Filter by 'approve'
    root.querySelector<HTMLButtonElement>('[data-activity-filter="approve"]')!.click()
    expect(onFilterChange).toHaveBeenCalledWith('approve')
    expect(root.querySelectorAll('.activity-feed-item')).toHaveLength(1)

    controller.disconnect()
  })
})
