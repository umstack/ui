import '../register.js'
import { afterEach, describe, expect, it } from 'vitest'
import { smallChartContract, timetable } from '../../../core/test-support/small-chart-contract.js'
import type { SmallChartTestProps } from '../../../core/test-support/small-chart-contract.js'
import type { UmHeatmap, UmSparkline } from '../elements/um-chart.js'

const attributes = {
  label: 'label', locale: 'locale', variant: 'variant', color: 'color', start: 'start', end: 'end', firstDayOfWeek: 'first-day-of-week',
}

function apply(element: Element, { kind: _, ...options }: SmallChartTestProps) {
  for (const [name, attribute] of Object.entries(attributes)) {
    const value: unknown = Reflect.get(options, name)
    if (value === undefined) element.removeAttribute(attribute)
    else element.setAttribute(attribute, String(value))
  }
  element.toggleAttribute('data-table', Reflect.get(options, 'dataTable') === true)
  for (const name of ['rows', 'columns', 'values', 'items', 'categories', 'labels']) {
    if (name in element) Reflect.set(element, name, Reflect.get(options, name))
  }
}

smallChartContract('Web', (props, container) => {
  const element = document.createElement(`um-${props.kind}`)
  apply(element, props)
  container.append(element)
  return { container, update: next => apply(element, next), flush: () => Promise.resolve(), destroy: () => container.remove() }
})

describe('sparkline and heatmap elements', () => {
  afterEach(() => document.body.replaceChildren())

  it('reads JSON attributes and treats malformed data as missing', async () => {
    document.body.innerHTML = `<um-sparkline label="Visits" values='[1,null,"x",4]' min="0" max="8"></um-sparkline>
      <um-heatmap label="Load" rows='["Mon","Tue"]' columns='[8,10]' values='[[1,0],"oops"]' row-height="20"></um-heatmap>
      <um-calendar-heatmap label="Days" year="2028" items='[{"date":"2028-02-29","value":3},{"date":7},null]'></um-calendar-heatmap>`
    const sparkline = document.querySelector('um-sparkline')!
    expect(sparkline.querySelector('svg')!.getAttribute('aria-label')).toContain('4 values from 1 to 4, first 1, last 4, 2 values without data')
    expect([...document.querySelectorAll('um-heatmap tr')].map(row => [...row.children].map(cell => cell.textContent))).toEqual([
      ['Category', '8', '10'], ['Mon', '1', '0'], ['Tue', 'No data', 'No data'],
    ])
    expect(document.querySelectorAll('um-calendar-heatmap tbody tr')).toHaveLength(366)
    sparkline.setAttribute('values', '{oops')
    await Promise.resolve()
    expect(sparkline.querySelector('.sparkline-empty')).not.toBeNull()
  })

  it('returns to the attribute when a data property is cleared and keeps one structure after a move', async () => {
    document.body.innerHTML = `<um-sparkline label="Visits" values="[1,2]" data-table></um-sparkline><section></section>`
    const sparkline = document.querySelector('um-sparkline') as UmSparkline
    sparkline.querySelector('details')!.open = true
    sparkline.values = [1, 2, 3]
    await Promise.resolve()
    expect(sparkline.querySelectorAll('td')).toHaveLength(3)
    sparkline.values = undefined
    await Promise.resolve()
    expect(sparkline.querySelectorAll('td')).toHaveLength(2)
    document.querySelector('section')!.append(sparkline)
    expect(sparkline.querySelectorAll('.sparkline')).toHaveLength(1)
    expect(sparkline.querySelector('details')!.open).toBe(true)
  })

  it('keeps the focus and the open table when heatmap data changes', async () => {
    const heatmap = document.createElement('um-heatmap') as UmHeatmap
    apply(heatmap, timetable)
    document.body.append(heatmap)
    const cursor = heatmap.querySelector<HTMLInputElement>('.chart-cursor')!
    heatmap.querySelector('details')!.open = true
    cursor.focus()
    heatmap.values = [[1, 2, 3], [4, 5, 6]]
    await Promise.resolve()
    expect(document.activeElement).toBe(cursor)
    expect(heatmap.querySelector('details')!.open).toBe(true)
    expect(cursor.getAttribute('aria-valuetext')).toBe('Mon, 08:30: 1')
  })
})
