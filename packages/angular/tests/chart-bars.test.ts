import '@angular/compiler'
import { createComponent, provideZonelessChangeDetection } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { chartBarsContract } from '../../core/test-support/chart-bars-contract.js'
import type { ChartBarsTestProps } from '../../core/test-support/chart-bars-contract.js'
import { UmAreaChart, UmBarChart, UmComboChart, UmLineChart, UmSmallMultiples } from '../dist/chart.js'

const inputs = {
  bar: ['label', 'description', 'hideLabel', 'labels', 'categories', 'series', 'layout', 'min', 'max', 'targets', 'ranges', 'comparison', 'hideLegend'],
  line: ['label', 'description', 'hideLabel', 'labels', 'categories', 'series', 'zeroBaseline', 'min', 'max', 'targets', 'ranges', 'comparison', 'hideLegend'],
  area: ['label', 'description', 'hideLabel', 'labels', 'categories', 'series', 'stacked', 'zeroBaseline', 'min', 'max', 'targets', 'ranges', 'comparison', 'hideLegend'],
  combo: ['label', 'description', 'hideLabel', 'labels', 'categories', 'series', 'barLayout', 'primaryAxisLabel', 'secondaryAxisLabel', 'formatSecondaryValue', 'targets', 'ranges', 'comparison', 'hideLegend'],
  multiples: ['label', 'description', 'hideLabel', 'labels', 'type', 'categories', 'panels', 'layout', 'stacked', 'targets', 'ranges', 'min', 'max'],
}

const components = {
  bar: UmBarChart,
  line: UmLineChart,
  area: UmAreaChart,
  combo: UmComboChart,
  multiples: UmSmallMultiples,
}

const start = () => createApplication({ providers: [provideZonelessChangeDetection()] })

chartBarsContract('Angular', async (initial, container) => {
  const app = await start()
  const ref = createComponent(components[initial.kind] as typeof UmLineChart, { environmentInjector: app.injector, hostElement: container })
  const update = (props: ChartBarsTestProps) => {
    for (const name of inputs[props.kind]) {
      const value: unknown = Reflect.get(props, name)
      if (value !== undefined) ref.setInput(name, value)
      else if (name === 'hideLabel' || name === 'hideLegend' || name === 'stacked') ref.setInput(name, false)
      else if (name === 'zeroBaseline') ref.setInput(name, true)
      else if (name === 'type') ref.setInput(name, 'line')
      else ref.setInput(name, undefined)
    }
    app.tick()
  }
  update(initial)
  app.attachView(ref.hostView)
  app.tick()
  return { container, update, flush: () => app.tick(), destroy: () => { ref.destroy(); app.destroy() } }
})
