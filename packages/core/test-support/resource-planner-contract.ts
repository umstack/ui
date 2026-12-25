import { afterEach, describe, expect, it, vi } from 'vitest'
import { moveResourceAllocation } from '../src/resource-planner.js'
import type { PlannerResource, ResourceAllocation, ResourceAllocationMoveEvent, ResourcePlannerOptions } from '../src/resource-planner.js'
import { scheduleMovesContract } from './schedule-moves-contract.js'

export interface ResourcePlannerTestView {
  container: HTMLElement
  update: (props: Partial<ResourcePlannerOptions>) => Promise<void>
  flush: () => Promise<void>
  destroy: () => void | Promise<void>
}

export const samplePlannerResources: PlannerResource[] = [
  { id: 'room-101', name: 'Аудиторія 101', group: 'Rooms', capacity: 40 },
  { id: 'room-202', name: 'Лабораторія 202', group: 'Rooms', capacity: 20 },
  { id: 'olena', name: 'Олена Коваль', group: 'Teachers', subtitle: 'Mathematics' },
]

export const samplePlannerAllocations: ResourceAllocation[] = [
  { id: 'a1', resourceId: 'room-101', title: 'Алгебра', start: '2026-09-15T09:00', end: '2026-09-15T11:00', color: 'primary' },
  { id: 'a2', resourceId: 'room-101', title: 'Фізика', start: '2026-09-15T10:00', end: '2026-09-15T12:00', color: 'warning' },
  { id: 'a3', resourceId: 'olena', title: 'Консультація', start: '2026-09-15T13:00', end: '2026-09-15T14:30', color: 'success' },
]

export function resourcePlannerContract(
  adapter: string,
  mount: (props: ResourcePlannerOptions) => Promise<ResourcePlannerTestView>,
) {
  describe(`${adapter} ResourcePlanner runtime`, () => {
    let view: ResourcePlannerTestView

    afterEach(async () => {
      await view?.destroy()
      document.body.replaceChildren()
    })

    const setup = async (props: Partial<ResourcePlannerOptions> = {}) => {
      view = await mount({
        label: 'Room and staff planner',
        resources: samplePlannerResources,
        allocations: samplePlannerAllocations,
        defaultDate: '2026-09-15',
        today: '2026-09-15',
        defaultView: 'day',
        locale: 'en-US',
        timeZone: 'Europe/Kyiv',
        startHour: 8,
        endHour: 18,
        ...props,
      })
      await view.flush()
    }

    it('renders one row per resource, flags double-booked conflicts, and filters by group', async () => {
      const onGroupChange = vi.fn()
      await setup({ onGroupChange })

      expect(view.container.querySelector<HTMLElement>('section.resource-planner')!.getAttribute('aria-label')).toBe('Room and staff planner')
      expect(view.container.querySelectorAll('.planner-row')).toHaveLength(3)

      const room101Row = view.container.querySelector<HTMLElement>('[data-resource-row="room-101"]')!
      expect(room101Row.dataset.conflict).toBe('true')
      expect(room101Row.querySelector('.planner-conflict-badge')!.textContent).toBe('Double-booked')

      const select = view.container.querySelector<HTMLSelectElement>('select.planner-group-select')!
      select.value = 'Teachers'
      select.dispatchEvent(new Event('change', { bubbles: true }))
      await view.flush()
      expect(onGroupChange).toHaveBeenCalledWith('Teachers')
      expect(view.container.querySelectorAll('.planner-row')).toHaveLength(1)
    })

    it('moves allocations across resources and time via keyboard and via action menu buttons', async () => {
      const onAllocationMove = vi.fn()
      const onSelectAllocation = vi.fn()
      await setup({ onAllocationMove, onSelectAllocation, stepMinutes: 30 })

      view.container.querySelector<HTMLButtonElement>('[data-allocation-id="a1"] .planner-allocation-btn')!.click()
      expect(onSelectAllocation).toHaveBeenCalledWith(expect.objectContaining({ id: 'a1' }))

      // Keyboard: lift a1 (room-101), ArrowDown -> room-202, ArrowRight -> +30 min, Enter -> drop
      const handle = view.container.querySelector<HTMLButtonElement>('[data-planner-handle="a1"]')!
      handle.click()
      await view.flush()
      const root = view.container.querySelector<HTMLElement>('section.resource-planner')!
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
      await view.flush()

      expect(onAllocationMove).toHaveBeenCalledWith({
        allocationId: 'a1',
        fromResourceId: 'room-101',
        toResourceId: 'room-202',
        start: '2026-09-15T09:30',
        end: '2026-09-15T11:30',
      })

      // Menu button alternative: reassign a1 to room-202
      view.container.querySelector<HTMLButtonElement>('[data-planner-menu-trigger="a1"]')!.click()
      await view.flush()
      view.container.querySelector<HTMLButtonElement>('.planner-menu [data-action="resource-room-202"]')!.click()
      await view.flush()

      expect(onAllocationMove).toHaveBeenLastCalledWith({
        allocationId: 'a1',
        fromResourceId: 'room-101',
        toResourceId: 'room-202',
        start: '2026-09-15T09:00',
        end: '2026-09-15T11:00',
      })
    })

    it('switches between day and week view and hides controls when readOnly', async () => {
      const onViewChange = vi.fn()
      await setup({ onViewChange })

      view.container.querySelector<HTMLButtonElement>('[data-view-mode="week"]')!.click()
      await view.flush()
      expect(onViewChange).toHaveBeenCalledWith('week')
      expect(view.container.querySelectorAll('.planner-slot-head')).toHaveLength(7)

      await view.update({ readOnly: true })
      expect(view.container.querySelector('[data-planner-handle]')).toBeNull()
      expect(view.container.querySelector('[data-planner-menu-trigger]')).toBeNull()
    })

    scheduleMovesContract<Partial<ResourcePlannerOptions>, ResourceAllocationMoveEvent>({
      setup,
      view: () => view,
      onMove: onAllocationMove => ({ onAllocationMove }),
      accept: move => ({ allocations: moveResourceAllocation(samplePlannerAllocations, move) }),
      refresh: () => ({ allocations: [...samplePlannerAllocations.map(allocation => ({ ...allocation })), { id: 'new', title: 'New', resourceId: 'olena', start: '2026-09-15T08:00' }] }),
      remove: () => ({ allocations: samplePlannerAllocations.filter(({ id }) => id !== 'a1') }),
      control: '[data-planner-handle="a1"]',
      keys: ['ArrowDown', 'ArrowRight'],
      title: 'Алгебра',
      from: 'Аудиторія 101, Tuesday, September 15, 09:00 AM – 11:00 AM',
      to: 'Лабораторія 202, Tuesday, September 15, 09:30 AM – 11:30 AM',
    })
  })
}
