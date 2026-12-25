import '@angular/compiler'
import { it } from 'vitest'
import { createComponent, provideZonelessChangeDetection } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { chartContract, expectUniqueIds, quarterlyBars } from '../../core/test-support/chart-contract.js'
import type { ChartTestProps } from '../../core/test-support/chart-contract.js'
import { UmBarChart, UmDonutChart, UmLineChart } from '../dist/chart.js'

const inputs = {
  line: ['label', 'description', 'hideLabel', 'labels', 'categories', 'series'],
  bar: ['label', 'description', 'hideLabel', 'labels', 'categories', 'series'],
  donut: ['label', 'description', 'hideLabel', 'labels', 'items', 'hideTotal'],
}

const components = { line: UmLineChart, bar: UmBarChart, donut: UmDonutChart }
const start = () => createApplication({ providers: [provideZonelessChangeDetection()] })
type App = Awaited<ReturnType<typeof start>>

function mountChart(app: App, initial: ChartTestProps, hostElement: HTMLElement) {
  const ref = createComponent(components[initial.kind] as typeof UmLineChart, { environmentInjector: app.injector, hostElement })
  const update = (props: ChartTestProps) => {
    for (const name of inputs[props.kind]) {
      const value: unknown = Reflect.get(props, name)
      ref.setInput(name, value ?? (name.startsWith('hide') ? false : undefined))
    }
    app.tick()
  }
  update(initial)
  app.attachView(ref.hostView)
  app.tick()
  return { ref, update }
}

chartContract('Angular', async (initial, container) => {
  const app = await start()
  const { ref, update } = mountChart(app, initial, container)
  return { container, update, flush: () => app.tick(), destroy: () => { ref.destroy(); app.destroy() } }
})

it('keeps two charts in one application independent', async () => {
  const app = await start()
  const container = document.createElement('div')
  for (let index = 0; index < 2; index++) mountChart(app, quarterlyBars, container.appendChild(document.createElement('div')))
  expectUniqueIds(container)
  app.destroy()
})
