import { afterEach, describe, expect, it, vi } from 'vitest'
import { activityFeedSample } from './activity-feed-contract.js'
import { commentThreadSample } from './comment-thread-contract.js'
import { comparisonColumnsSample, comparisonRowsSample } from './comparison-table-contract.js'
import { flowDiagramSampleEdges, flowDiagramSampleNodes } from './flow-diagram-contract.js'
import { orgChartSample } from './org-chart-contract.js'
import { pivotSampleData } from './pivot-table-contract.js'
import { seatMapSample } from './seat-map-contract.js'

/** Props for one page with all seven components. */
export const serverPage = {
  orgChart: { items: orgChartSample, label: 'Team', searchable: true },
  flowDiagram: { nodes: flowDiagramSampleNodes, edges: flowDiagramSampleEdges, label: 'Route' },
  comparisonTable: { columns: comparisonColumnsSample, rows: comparisonRowsSample, label: 'Plans' },
  pivotTable: { data: pivotSampleData, rows: ['faculty'], columns: ['term'], valueField: 'enrolled', label: 'Students' },
  commentThread: { comments: [{ id: 'unsafe', author: '"><b>Guest', body: '<img src=x onerror=alert(1)>' }, ...commentThreadSample], label: 'Review' },
  activityFeed: { items: activityFeedSample, label: 'History' },
  seatMap: { items: seatMapSample, label: 'Hall', name: 'seat', defaultSelectedIds: ['a1'] },
}

export interface ServerViewHarness {
  /** Markup of the page from the server renderer of the framework. */
  render: () => string | Promise<string>
  /** Starts the framework on a container that holds the markup. */
  hydrate: (container: HTMLElement) => Promise<{ destroy: () => void | Promise<void> }>
}

/** Browser globals are missing on a server, so nothing may read them while it renders. */
async function renderOnServer(render: ServerViewHarness['render']): Promise<HTMLElement> {
  const container = document.createElement('div')
  let html: string
  try {
    for (const name of ['document', 'window', 'HTMLElement', 'Element', 'Node']) vi.stubGlobal(name, undefined)
    html = await render()
  } finally {
    vi.unstubAllGlobals()
  }
  container.innerHTML = html
  return container
}

/** The first HTML holds the content, and the browser takes the same elements over. */
export function serverViewContract(adapter: string, { render, hydrate }: ServerViewHarness) {
  describe(`${adapter} diagrams and tables on a server`, () => {
    let app: { destroy: () => void | Promise<void> } | undefined
    afterEach(async () => {
      await app?.destroy()
      app = undefined
      document.body.replaceChildren()
      vi.restoreAllMocks()
    })

    it('sends the content of all seven components as safe markup', async () => {
      const container = await renderOnServer(render)
      const text = (selector: string) => container.querySelector(selector)?.textContent
      expect([...container.querySelectorAll('section')].map(section => section.getAttribute('aria-label')))
        .toEqual(['Team', 'Route', 'Plans', 'Students', 'Review', 'History', 'Hall'])
      expect(text('[role="treeitem"][data-org-value="eng"]')).toContain('Taras Melnyk')
      expect(text('[data-flow-node="legal"]')).toContain('Legal check')
      expect(text('tr[data-row-key="sso"]')).toContain('Not included')
      expect(text('.pivot-table-grand-cell')).toBe('200')
      expect(text('.comment-thread-text')).toBe('<img src=x onerror=alert(1)>')
      expect(container.querySelector('.comment-thread-text img, .comment-thread b')).toBeNull()
      expect(container.querySelectorAll('.activity-feed-item')).toHaveLength(2)
      expect(container.querySelector<HTMLInputElement>('input[name="seat"]')?.value).toBe('a1')
      // Styles need the state of the element itself, and generated ids would differ between the server and the browser.
      expect(container.querySelector('.comparison-table')?.getAttribute('data-sticky-header')).toBe('true')
      expect(container.innerHTML).not.toContain('um-view-')
    })

    it('hydrates without replacing elements or losing text typed before the script arrived', async () => {
      const problems = [vi.spyOn(console, 'error').mockImplementation(() => {}), vi.spyOn(console, 'warn').mockImplementation(() => {})]
      const container = await renderOnServer(render)
      document.body.append(container)
      const selectors = ['[data-org-value="eng"]', '[data-flow-node="legal"]', 'tr[data-row-key="sso"]', '.pivot-table-wrapper', '[data-comment-root-input]', '[data-activity-group]', '[data-seat-id="a1"]']
      const before = selectors.map(selector => container.querySelector(selector))
      const field = container.querySelector<HTMLTextAreaElement>('[data-comment-root-input]')!
      field.value = 'Typed early'
      field.focus()

      app = await hydrate(container)
      expect(problems.flatMap(problem => problem.mock.calls)).toEqual([])
      selectors.forEach((selector, index) => expect(container.querySelector(selector), selector).toBe(before[index]))
      expect(field.value).toBe('Typed early')
      expect(document.activeElement).toBe(field)

      // The controllers are live.
      container.querySelector<HTMLElement>('[data-seat-id="b1"]')!.click()
      expect([...container.querySelectorAll<HTMLInputElement>('input[name="seat"]')].map(input => input.value)).toEqual(['a1', 'b1'])
    })
  })
}
