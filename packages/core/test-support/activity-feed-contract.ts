import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ActivityEvent, ActivityFeedOptions } from '../src/activity-feed.js'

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
  })
}
