import '@angular/compiler'
import { createComponent, provideZonelessChangeDetection } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { smallChartContract } from '../../core/test-support/small-chart-contract.js'
import type { SmallChartTestProps } from '../../core/test-support/small-chart-contract.js'
import { UmCalendarHeatmap, UmHeatmap, UmSparkline } from '../dist/chart.js'

const components = { sparkline: UmSparkline, heatmap: UmHeatmap, 'calendar-heatmap': UmCalendarHeatmap }

smallChartContract('Angular', async ({ kind, ...initial }, container) => {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const ref = createComponent(components[kind] as typeof UmHeatmap, { environmentInjector: app.injector, hostElement: container })
  let names: string[] = []
  const update = (options: Partial<SmallChartTestProps>) => {
    const next = Object.entries(options).filter(([name]) => name !== 'kind')
    for (const name of names) if (!(name in options)) ref.setInput(name, undefined)
    for (const [name, value] of next) ref.setInput(name, value)
    names = next.map(([name]) => name)
    app.tick()
  }
  update(initial)
  app.attachView(ref.hostView)
  app.tick()
  return { container, update, flush: () => app.tick(), destroy: () => { ref.destroy(); app.destroy() } }
})
