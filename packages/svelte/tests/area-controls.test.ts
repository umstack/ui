import { flushSync, mount, tick, unmount } from 'svelte'
import { areaControlsContract } from '../../core/test-support/area-controls-contract.js'
import Harness from './AreaControlsHarness.svelte'

const makeMount = (name: 'ContextMenu' | 'HoverCard' | 'Menubar' | 'RangeSlider' | 'Splitter') => async (props: object, parent: HTMLElement = document.body) => {
  const container = document.createElement('div')
  parent.append(container)
  const app = mount(Harness, { target: container, props: { name, initial: props } })
  const flush = async () => { flushSync(); await tick(); flushSync() }
  await flush()
  return {
    container,
    flush,
    destroy: () => unmount(app),
    async update(next: object) { app.update(next); await flush() },
  }
}

areaControlsContract('Svelte', {
  Splitter: makeMount('Splitter'),
  HoverCard: makeMount('HoverCard'),
  ContextMenu: makeMount('ContextMenu'),
  RangeSlider: makeMount('RangeSlider'),
  Menubar: makeMount('Menubar'),
})
