import '@angular/compiler'
import { createComponent, provideZonelessChangeDetection } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { chartBarsContract } from '../../core/test-support/chart-bars-contract.js'
import type { ChartBarsTestProps } from '../../core/test-support/chart-bars-contract.js'
import { UmAreaChart, UmBarChart, UmComboChart, UmLineChart, UmSmallMultiples } from '../dist/chart.js'

const common = ['label', 'description', 'hideLabel', 'locale', 'formatValue', 'labels', 'categories', 'height', 'min', 'max', 'targets', 'ranges']
const cartesian = [...common, 'series', 'comparison', 'hideLegend']
const inputs = {
  bar: [...cartesian, 'layout'],
  line: [...cartesian, 'zeroBaseline'],
  area: [...cartesian, 'stacked', 'zeroBaseline'],
  combo: [
    ...cartesian, 'barLayout', 'zeroBaseline', 'secondaryZeroBaseline', 'primaryAxisLabel', 'secondaryAxisLabel',
    'formatSecondaryValue', 'secondaryMin', 'secondaryMax',
  ],
  multiples: [...common, 'type', 'panels', 'layout', 'stacked', 'zeroBaseline', 'minPanelWidth'],
}
/** Inputs with a default value; the others are `undefined` when left out. */
const defaults: Record<string, unknown> = {
  hideLabel: false, hideLegend: false, stacked: false, zeroBaseline: true, secondaryZeroBaseline: true, type: 'line',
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
    for (const name of inputs[props.kind]) ref.setInput(name, Reflect.get(props, name) ?? defaults[name])
    app.tick()
  }
  update(initial)
  app.attachView(ref.hostView)
  app.tick()
  return { container, update, flush: () => app.tick(), destroy: () => { ref.destroy(); app.destroy() } }
})
