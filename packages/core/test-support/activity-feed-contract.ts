import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ActivityEvent, ActivityFeedOptions, ActivityGroup } from '../src/activity-feed.js'

export interface ActivityFeedTestView {
  container: HTMLElement
  update: (props: Partial<ActivityFeedOptions>) => Promise<void>
  flush: () => Promise<void>
  destroy: () => void | Promise<void>
}

export const activityFeedSample: ActivityEvent[] = [
  { id: '1', type: 'edit', actor: 'Olena Kovalenko', target: 'Syllabus', summary: 'Edited intro', time: '10:00' },
  { id: '2', type: 'edit', actor: 'Taras Melnyk', target: 'Syllabus', summary: 'Edited schedule', time: '10:05' },
  { id: '3', type: 'publish', actor: 'Iryna Bondar', target: 'Syllabus', summary: 'Published course', time: '10:30', color: 'success' },
]

/** Shared contract suite proving identical ActivityFeed behavior across all seven adapters. */
export function activityFeedContract(adapter: string, mount: (props: ActivityFeedOptions) => Promise<ActivityFeedTestView>) {
  describe(`${adapter} ActivityFeed runtime`, () => {
    let view: ActivityFeedTestView | undefined
    afterEach(async () => {
      await view?.destroy()
      view = undefined
      document.body.replaceChildren()
    })

    const setup = async (props: Partial<ActivityFeedOptions> = {}) => {
      view = await mount({ items: activityFeedSample, label: 'Course activity', filterable: true, ...props })
      await view.flush()
    }

    it('joins similar events into expandable groups and announces expansion', async () => {
      const onExpandedGroupsChange = vi.fn()
      await setup({ onExpandedGroupsChange })

      expect(view!.container.querySelector('section.activity-feed')?.getAttribute('aria-label')).toBe('Course activity')
      expect(view!.container.querySelectorAll('.activity-feed-item')).toHaveLength(2)

      const expand = view!.container.querySelector<HTMLButtonElement>('[data-activity-group]')!
      expect(expand.getAttribute('aria-expanded')).toBe('false')
      expand.click()
      await view!.flush()

      expect(onExpandedGroupsChange).toHaveBeenCalledWith(['grp:1'])
      expect(view!.container.querySelectorAll('.activity-feed-subitem')).toHaveLength(2)
      expect(view!.container.querySelector('[role="status"]')?.textContent).toContain('Expanded group of 2')
    })

    it('filters by event type in both uncontrolled and controlled modes', async () => {
      const onFilterChange = vi.fn()
      await setup({ onFilterChange })

      view!.container.querySelector<HTMLButtonElement>('[data-activity-filter="publish"]')!.click()
      await view!.flush()
      expect(onFilterChange).toHaveBeenCalledWith('publish')
      expect(view!.container.querySelectorAll('.activity-feed-item')).toHaveLength(1)

      await view!.update({ filter: null })
      expect(view!.container.querySelectorAll('.activity-feed-item')).toHaveLength(2)
    })

    const entries = () => [...view!.container.querySelectorAll<HTMLElement>('.activity-feed-item')]
    const upload = (id: string, extra: Partial<ActivityEvent> = {}): ActivityEvent =>
      ({ id, type: 'upload', actor: 'Olena Kovalenko', target: 'Library', summary: `File ${id}`, time: id, ...extra })

    it('joins by time window, and an event without a time does not reset the window', async () => {
      await setup({ groupWindowMs: 1000, items: [upload('a', { timestamp: 5000 }), upload('b', { timestamp: 4500 }), upload('c'), upload('d', { timestamp: 2000 })] })
      expect(entries().map(entry => entry.querySelector('.activity-feed-count-badge')?.textContent)).toEqual(['3', undefined])
    })

    it('does not join events of different days in the time zone of the reader', async () => {
      const items = [upload('a', { dateTime: '2026-03-10T22:30:00Z' }), upload('b', { dateTime: '2026-03-10T21:30:00Z' })]
      await setup({ items })
      expect(entries()).toHaveLength(1)
      // 21:30 UTC is 23:30 in Kyiv, and 22:30 UTC is already the next day there.
      await view!.update({ timeZone: 'Europe/Kyiv' })
      expect(entries()).toHaveLength(2)
    })

    it('keeps an open group open, with focus, when a new event joins it', async () => {
      await setup()
      const toggle = view!.container.querySelector<HTMLElement>('[data-activity-group]')!
      toggle.focus()
      toggle.click()
      await view!.flush()
      await view!.update({ items: [{ id: '0', type: 'edit', actor: 'Iryna Bondar', target: 'Syllabus', summary: 'Edited goals', time: '10:10' }, ...activityFeedSample] })
      expect(view!.container.querySelector('[data-activity-group]')).toBe(toggle)
      expect(document.activeElement).toBe(toggle)
      expect(toggle.getAttribute('aria-expanded')).toBe('true')
      expect(view!.container.querySelectorAll('.activity-feed-subitem')).toHaveLength(3)
      toggle.click()
      await view!.flush()
      expect(toggle.getAttribute('aria-expanded')).toBe('false')
    })

    it('says only what is true for the whole group, with translated type names', async () => {
      const groupedSummary = vi.fn((group: ActivityGroup, type?: string) => `${group.actors.length} | ${type ?? 'mixed'} | ${group.target ?? 'mixed'}`)
      await setup({ groupBy: 'actor', typeLabels: { upload: 'Завантаження' }, labels: { groupedSummary }, items: [upload('a'), upload('b', { target: 'Archive' })] })
      expect(entries()[0]!.querySelector('.activity-feed-title')?.textContent).toBe('1 | Завантаження | mixed')
    })

    it('shows loaded pages first, then asks for more, and does not lose focus', async () => {
      const onLoadMore = vi.fn()
      const items = ['a', 'b', 'c'].map(id => upload(id, { target: id }))
      await setup({ items, pageSize: 2, hasMore: true, onLoadMore })
      const more = view!.container.querySelector<HTMLElement>('[data-activity-load-more]')!
      more.focus()
      more.click()
      await view!.flush()
      expect(entries()).toHaveLength(3)
      expect(onLoadMore).not.toHaveBeenCalled()

      more.click()
      await view!.flush()
      expect(onLoadMore).toHaveBeenCalledTimes(1)
      await view!.update({ loadingMore: true })
      expect(document.activeElement).toBe(more)
      more.click()
      await view!.flush()
      expect(onLoadMore).toHaveBeenCalledTimes(1)

      await view!.update({ loadingMore: false, hasMore: false, items: [...items, upload('d', { target: 'd' })] })
      expect(view!.container.querySelector('[data-activity-load-more]')).toBeNull()
      expect(document.activeElement).toBe(entries()[3])
    })

    it('links safe addresses only', async () => {
      const links = ['course.html', 'https://example.edu', 'mailto:a@example.edu', 'javascript:alert(1)', ' jAvAsCrIpT:alert(1)', 'data:text/html,x']
      await setup({ groupBy: 'none', items: links.map((href, index) => upload(String(index), { href })) })
      expect([...view!.container.querySelectorAll('a')].map(link => link.getAttribute('href'))).toEqual(links.slice(0, 3))
    })
  })
}
