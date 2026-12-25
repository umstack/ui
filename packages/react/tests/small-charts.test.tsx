import { StrictMode, act, type ComponentType } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import { attendance, smallChartContract, timetable, visits } from '../../core/test-support/small-chart-contract.js'
import type { SmallChartTestProps } from '../../core/test-support/small-chart-contract.js'
import { CalendarHeatmap, Heatmap, Sparkline } from '../src/chart.js'

const components = { sparkline: Sparkline, heatmap: Heatmap, 'calendar-heatmap': CalendarHeatmap }
const Example = ({ kind, ...options }: SmallChartTestProps) => {
  const Chart = components[kind] as ComponentType<object>
  return <Chart {...options} />
}

smallChartContract('React', async (initial, container) => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const root = createRoot(container)
  const render = async (props: SmallChartTestProps) => { await act(async () => root.render(<StrictMode><Example {...props} /></StrictMode>)) }
  await render(initial)
  return {
    container,
    update: render,
    flush: async () => { await act(async () => {}) },
    destroy: async () => { await act(async () => root.unmount()) },
  }
})

it('hydrates server markup without a mismatch', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const charts = <><Example {...visits} /><Example {...timetable} /><Example {...attendance} /></>
  const container = document.createElement('div')
  container.innerHTML = renderToString(charts)
  const recoverable = vi.fn()
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  const root = await act(async () => hydrateRoot(container, charts, { onRecoverableError: recoverable }))
  expect(recoverable).not.toHaveBeenCalled()
  expect(error).not.toHaveBeenCalled()
  await act(async () => root.unmount())
  error.mockRestore()
  vi.unstubAllGlobals()
})

it('forwards attributes without leaking chart options', () => {
  const container = document.createElement('div')
  container.innerHTML = renderToString(<>
    <Sparkline id="trend" className="wide" label="Trend" values={[1]} categories={['a']} min={0} max={2} color={2} locale="uk" />
    <Heatmap id="load" label="Load" rows={['a']} columns={['b']} values={[[1]]} min={0} max={2} color={2} rowHeight={20} />
    <CalendarHeatmap id="days" label="Days" items={[]} year={2026} start="2026-01-01" end="2026-01-02" firstDayOfWeek="mon" />
  </>)
  expect(container.querySelector('#trend')!.getAttributeNames().sort()).toEqual(['class', 'id'])
  expect(container.querySelector('#trend')!.className).toBe('sparkline wide')
  for (const id of ['load', 'days']) {
    expect(container.querySelector(`#${id}`)!.getAttributeNames().sort()).toEqual(['aria-labelledby', 'class', 'data-type', 'id'])
  }
})
