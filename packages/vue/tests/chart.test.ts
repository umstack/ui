import { createApp, createSSRApp, h, nextTick, shallowRef } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, expect, it, vi } from 'vitest'
import { chartContract, expectUniqueIds, quarterlyBars, quarterlySales } from '../../core/test-support/chart-contract.js'
import type { ChartTestProps } from '../../core/test-support/chart-contract.js'
import { BarChart, DonutChart, LineChart } from '../src/chart.js'

const components = { line: LineChart, bar: BarChart, donut: DonutChart }
const node = ({ kind, ...options }: ChartTestProps) => h(components[kind] as typeof LineChart, options as never)

chartContract('Vue', async (initial, container) => {
  const props = shallowRef(initial)
  const app = createApp({ render: () => node(props.value) })
  app.mount(container)
  return {
    container,
    update: async next => { props.value = next; await nextTick() },
    flush: () => nextTick(),
    destroy: () => app.unmount(),
  }
})

afterEach(() => { vi.restoreAllMocks(); document.body.replaceChildren() })

it('hydrates server markup without a mismatch', async () => {
  const example = { render: () => h('div', [node(quarterlySales), node(quarterlyBars)]) }
  const container = document.createElement('div')
  document.body.append(container)
  container.innerHTML = await renderToString(createSSRApp(example))
  const before = container.querySelector('.chart-image')!
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  const app = createSSRApp(example)
  app.mount(container)
  await nextTick()
  expect(warn).not.toHaveBeenCalled()
  expect(error).not.toHaveBeenCalled()
  expect(container.querySelector('.chart-image')).toBe(before)
  expectUniqueIds(container)
  app.unmount()
})

it('puts consumer attributes on the figure', () => {
  const container = document.createElement('div')
  const app = createApp({ render: () => h(DonutChart, { label: 'Shares', items: [{ label: 'A', value: 1 }], class: 'wide', id: 'shares', 'aria-labelledby': 'other' } as never) })
  app.mount(container)
  expect([...container.querySelector('figure')!.classList].sort()).toEqual(['chart', 'wide'])
  expect(container.querySelector('figure')!.id).toBe('shares')
  expect(container.querySelector('figure')!.getAttribute('aria-labelledby')).toBe(container.querySelector('.chart-title')!.id)
  app.unmount()
})
