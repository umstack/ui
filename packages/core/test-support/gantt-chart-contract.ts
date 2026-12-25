import { afterEach, describe, expect, it, vi } from 'vitest'
import type { GanttChartOptions, GanttTask } from '../src/gantt-chart.js'

export interface GanttChartTestView {
  container: HTMLElement
  update: (props: Partial<GanttChartOptions>) => Promise<void>
  flush: () => Promise<void>
  destroy: () => void | Promise<void>
}

export const sampleGanttTasks: GanttTask[] = [
  { id: 'plan', title: 'Підготовка програми', start: '2026-09-01', end: '2026-09-05', progress: 100, color: 'success' },
  { id: 'build', title: 'Розробка матеріалів', start: '2026-09-06', end: '2026-09-12', progress: 60, dependencies: ['plan'], color: 'primary' },
  { id: 'launch', title: 'Старт семестру', start: '2026-09-13', milestone: true, dependencies: ['build'] },
]

export function ganttChartContract(
  adapter: string,
  mount: (props: GanttChartOptions) => Promise<GanttChartTestView>,
) {
  describe(`${adapter} GanttChart runtime`, () => {
    let view: GanttChartTestView

    afterEach(async () => {
      await view?.destroy()
      document.body.replaceChildren()
    })

    const setup = async (props: Partial<GanttChartOptions> = {}) => {
      view = await mount({
        label: 'Course plan',
        tasks: sampleGanttTasks,
        today: '2026-09-08',
        locale: 'en-US',
        ...props,
      })
      await view.flush()
    }

    it('renders tasks, milestones, dependency links, and scale switcher', async () => {
      const onScaleChange = vi.fn()
      await setup({ onScaleChange })

      expect(view.container.querySelector<HTMLElement>('section.gantt-chart')!.getAttribute('aria-label')).toBe('Course plan')
      expect(view.container.querySelectorAll('.gantt-row')).toHaveLength(3)
      expect(view.container.querySelectorAll('.gantt-link-path')).toHaveLength(2)
      expect(view.container.querySelector('[data-task-id="launch"]')?.classList.contains('gantt-milestone')).toBe(true)
      expect(view.container.querySelector('[data-task-row="build"]')!.textContent).toContain('Depends on Підготовка програми')

      view.container.querySelector<HTMLButtonElement>('[data-scale-mode="week"]')!.click()
      await view.flush()
      expect(onScaleChange).toHaveBeenCalledWith('week')
      expect(view.container.querySelector<HTMLElement>('section.gantt-chart')!.dataset.scale).toBe('week')
    })

    it('shifts and resizes tasks via keyboard handle and via action menu buttons', async () => {
      const onTaskChange = vi.fn()
      const onSelectTask = vi.fn()
      await setup({ onTaskChange, onSelectTask })

      view.container.querySelector<HTMLButtonElement>('[data-task-row="build"] .gantt-task-title')!.click()
      expect(onSelectTask).toHaveBeenCalledWith(expect.objectContaining({ id: 'build' }))

      // Keyboard: lift build, Shift+ArrowRight extends end by 1 day, Enter confirms
      const handle = view.container.querySelector<HTMLButtonElement>('[data-gantt-handle="build"]')!
      handle.click()
      await view.flush()
      const root = view.container.querySelector<HTMLElement>('section.gantt-chart')!
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true }))
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
      await view.flush()

      expect(onTaskChange).toHaveBeenCalledWith({
        taskId: 'build',
        start: '2026-09-06',
        end: '2026-09-13',
      })

      // Menu button alternative: shift earlier (-1 day)
      view.container.querySelector<HTMLButtonElement>('[data-gantt-menu-trigger="build"]')!.click()
      await view.flush()
      view.container.querySelector<HTMLButtonElement>('.gantt-menu [data-action="shift-earlier"]')!.click()
      await view.flush()

      expect(onTaskChange).toHaveBeenLastCalledWith({
        taskId: 'build',
        start: '2026-09-05',
        end: '2026-09-11',
      })
    })

    it('hides controls in readOnly mode and shows empty message when tasks are empty', async () => {
      await setup({ readOnly: true })
      expect(view.container.querySelector('[data-gantt-handle]')).toBeNull()
      expect(view.container.querySelector('[data-gantt-menu-trigger]')).toBeNull()

      await view.update({ tasks: [] })
      expect(view.container.querySelector('.gantt-empty')!.textContent).toBe('No tasks planned.')
    })
  })
}
