import { flushSync, mount, unmount } from 'svelte'
import { expect, it } from 'vitest'
import { chartContract, expectUniqueIds, quarterlyBars } from '../../core/test-support/chart-contract.js'
import { DonutChart } from '../src/chart.js'
import Harness from './ChartHarness.svelte'

chartContract('Svelte', (initial, container) => {
  const app = mount(Harness, { target: container, props: { initial } })
  flushSync()
  return {
    container,
    update: next => { app.update(next); flushSync() },
    flush: () => flushSync(),
    destroy: () => unmount(app),
  }
})

it('puts consumer attributes on the figure', async () => {
  const container = document.createElement('div')
  const app = mount(DonutChart, { target: container, props: { label: 'Shares', items: [{ label: 'A', value: 1 }], class: 'wide', id: 'shares' } })
  expect(container.querySelector('figure')!.className).toBe('chart wide')
  expect(container.querySelector('figure')!.id).toBe('shares')
  await unmount(app)
})

it('keeps two charts in one page independent', async () => {
  const container = document.createElement('div')
  const apps = [0, 1].map(() => mount(Harness, { target: container, props: { initial: quarterlyBars } }))
  flushSync()
  expectUniqueIds(container)
  await Promise.all(apps.map(app => unmount(app)))
})
