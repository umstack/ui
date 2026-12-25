import '../register.js'
import { afterEach, describe, expect, it } from 'vitest'
import { chartContract, expectUniqueIds, quarterlyBars, quarterlySales } from '../../../core/test-support/chart-contract.js'
import type { ChartTestProps } from '../../../core/test-support/chart-contract.js'
import type { UmDonutChart, UmLineChart } from '../elements/um-chart.js'

function apply(element: Element, { kind: _, ...options }: ChartTestProps) {
  for (const name of ['label', 'description', 'locale', 'height', 'size']) {
    const value = Reflect.get(options, name)
    if (value === undefined) element.removeAttribute(name)
    else element.setAttribute(name, String(value))
  }
  element.toggleAttribute('hide-label', options.hideLabel === true)
  element.toggleAttribute('hide-total', Reflect.get(options, 'hideTotal') === true)
  for (const name of ['categories', 'series', 'items', 'labels']) {
    if (name in element) Reflect.set(element, name, Reflect.get(options, name))
  }
}

chartContract('Web', (props, container) => {
  const element = document.createElement(`um-${props.kind}-chart`)
  apply(element, props)
  container.append(element)
  return {
    container,
    update: next => apply(element, next),
    flush: () => Promise.resolve(),
    destroy: () => container.remove(),
  }
})

describe('chart elements', () => {
  afterEach(() => document.body.replaceChildren())

  it('reads JSON attributes and treats malformed data as empty', async () => {
    document.body.innerHTML = `<um-line-chart label="Visits" categories='["Mon","Tue"]'
      series='[{"name":"Visits","values":[1,null]}]'></um-line-chart>
      <um-donut-chart label="Shares" items='[{"label":"A","value":3},{"label":"B","value":"x"}]'></um-donut-chart>`
    const line = document.querySelector('um-line-chart')!
    expect([...line.querySelectorAll('td')].map(cell => cell.textContent)).toEqual(['1', 'No data'])
    const donut = document.querySelector('um-donut-chart')!
    expect([...donut.querySelectorAll('tbody tr')].map(row => row.textContent)).toEqual(['A3100%', 'BNo data–'])
    line.setAttribute('series', '{oops')
    donut.setAttribute('items', '[null, 4]')
    await Promise.resolve()
    expect(line.querySelector('.chart-empty')).not.toBeNull()
    expect(donut.querySelector('.chart-empty')).not.toBeNull()
  })

  it('keeps numeric category names in place', () => {
    document.body.innerHTML = `<um-bar-chart label="Years" categories='[2024, "2025", 2026]' series='[{"name":"x","values":[1,2,3]}]'></um-bar-chart>`
    expect([...document.querySelectorAll('tbody th')].map(cell => cell.textContent)).toEqual(['2024', '2025', '2026'])
  })

  it('keeps focus and the open table across updates, and one structure across moves', async () => {
    const chart = document.createElement('um-line-chart') as UmLineChart
    apply(chart, quarterlySales)
    document.body.append(chart)
    const cursor = chart.querySelector<HTMLInputElement>('.chart-cursor')!
    chart.querySelector('details')!.open = true
    cursor.focus()
    chart.series = [{ name: 'Online', values: [1, 2, 3] }]
    await Promise.resolve()
    expect(document.activeElement).toBe(cursor)
    expect(chart.querySelector('details')!.open).toBe(true)
    expect(chart.querySelectorAll('td')[2]!.textContent).toBe('3')

    const target = document.createElement('div')
    document.body.append(target)
    target.append(chart)
    expect(chart.querySelectorAll('figure')).toHaveLength(1)
    expect(chart.querySelector('.chart-tooltip')).toBeNull()
    cursor.value = '1'
    cursor.dispatchEvent(new Event('input', { bubbles: true }))
    expect(chart.querySelectorAll('.chart-tooltip')).toHaveLength(1)
  })

  it('keeps two charts in one page independent', () => {
    for (let index = 0; index < 2; index++) {
      const chart = document.createElement('um-bar-chart')
      apply(chart, quarterlyBars)
      document.body.append(chart)
    }
    expectUniqueIds(document.body)
  })

  it('returns to the attribute when a data property is cleared', async () => {
    document.body.innerHTML = `<um-donut-chart label="Shares" items='[{"label":"A","value":3}]'></um-donut-chart>`
    const donut = document.querySelector('um-donut-chart') as UmDonutChart
    donut.items = [{ label: 'B', value: 1 }, { label: 'C', value: 1 }]
    await Promise.resolve()
    expect(donut.querySelectorAll('tbody tr')).toHaveLength(2)
    donut.items = undefined
    await Promise.resolve()
    expect(donut.querySelector('tbody th')!.textContent).toBe('A')
  })
})
