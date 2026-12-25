import '../register.js'
import { afterEach, expect, it } from 'vitest'
import { chartBarsContract } from '../../../core/test-support/chart-bars-contract.js'
import type { ChartBarsTestProps } from '../../../core/test-support/chart-bars-contract.js'

const tagByKind = {
  bar: 'um-bar-chart',
  line: 'um-line-chart',
  area: 'um-area-chart',
  combo: 'um-combo-chart',
  multiples: 'um-small-multiples',
} as const

function apply(element: Element, { kind: _, ...options }: ChartBarsTestProps) {
  for (const [prop, attr] of [
    ['label', 'label'],
    ['description', 'description'],
    ['locale', 'locale'],
    ['height', 'height'],
    ['layout', 'layout'],
    ['barLayout', 'bar-layout'],
    ['primaryAxisLabel', 'primary-axis-label'],
    ['secondaryAxisLabel', 'secondary-axis-label'],
    ['type', 'type'],
    ['minPanelWidth', 'min-panel-width'],
    ['min', 'min'],
    ['max', 'max'],
    ['secondaryMin', 'secondary-min'],
    ['secondaryMax', 'secondary-max'],
    ['zeroBaseline', 'zero-baseline'],
    ['secondaryZeroBaseline', 'secondary-zero-baseline'],
  ] as const) {
    const value = Reflect.get(options, prop)
    if (value === undefined) element.removeAttribute(attr)
    else element.setAttribute(attr, String(value))
  }
  element.toggleAttribute('hide-label', options.hideLabel === true)
  element.toggleAttribute('stacked', Reflect.get(options, 'stacked') === true)
  element.toggleAttribute('hide-legend', Reflect.get(options, 'hideLegend') === true)
  for (const name of ['categories', 'series', 'targets', 'ranges', 'comparison', 'panels', 'labels', 'formatValue', 'formatSecondaryValue']) {
    if (name in element) Reflect.set(element, name, Reflect.get(options, name))
  }
}

chartBarsContract('Web', (props, container) => {
  const element = document.createElement(tagByKind[props.kind])
  apply(element, props)
  container.append(element)
  return {
    container,
    update: next => apply(element, next),
    flush: () => Promise.resolve(),
    destroy: () => container.remove(),
  }
})

afterEach(() => document.body.replaceChildren())

it('reads JSON attributes for targets, ranges, comparison, combo series, and panels', () => {
  document.body.innerHTML = `
    <um-combo-chart label="Orders" primary-axis-label="Orders" secondary-axis-label="Rate"
      categories='["Jan","Feb"]'
      series='[{"name":"Orders","type":"bar","values":[100,120]},{"name":"Rate","type":"line","axis":"secondary","values":[3,4]}]'
      targets='[{"label":"Goal","value":110}]'
      ranges='[{"label":"Band","from":90,"to":115}]'></um-combo-chart>
    <um-small-multiples label="Regions" type="area" stacked categories='["Q1","Q2"]'
      panels='[{"label":"North","series":[{"name":"A","values":[10,20]}]},{"label":"South","series":[{"name":"A","values":[30,40]}]}]'></um-small-multiples>
  `
  const combo = document.querySelector('um-combo-chart')!
  expect(combo.querySelectorAll('.chart-image .chart-mark[data-kind="target"]')).toHaveLength(1)
  expect(combo.querySelectorAll('.chart-image .chart-mark[data-kind="range"]')).toHaveLength(1)
  expect([...combo.querySelectorAll('.chart-axis[data-role="title"]')].map(el => el.textContent)).toEqual(['Orders', 'Rate'])
  const multiples = document.querySelector('um-small-multiples')!
  expect(multiples.querySelectorAll('figure.chart')).toHaveLength(2)
})

it('explores small multiples again after the element moved in the page', async () => {
  document.body.innerHTML = `<main></main><um-small-multiples label="Regions" categories='["Q1","Q2"]'
    panels='[{"label":"North","series":[{"name":"A","values":[10,20]}]}]'></um-small-multiples>`
  const element = document.querySelector('um-small-multiples')!
  document.querySelector('main')!.append(element)
  const cursor = element.querySelector<HTMLInputElement>('.chart-cursor')!
  cursor.value = '1'
  cursor.dispatchEvent(new Event('input', { bubbles: true }))
  expect(cursor.getAttribute('aria-valuetext')).toBe('Q2: 20')

  element.setAttribute('panels', '[{"label":"North","series":[{"name":"A","values":[10,99]}]}]')
  await Promise.resolve()
  expect(cursor.getAttribute('aria-valuetext')).toBe('Q2: 99')
})

it('draws no target line or range at zero for a JSON value that is not a number', () => {
  document.body.innerHTML = `<um-line-chart label="Orders" categories='["Jan"]' series='[{"name":"Orders","values":[5]}]'
    targets='[{"label":"Goal","value":null}]' ranges='[{"label":"Usual","from":null,"to":4}]'></um-line-chart>`
  expect(document.querySelectorAll('[data-kind="target"], [data-kind="range"]')).toHaveLength(0)
})
