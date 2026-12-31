import { createApp, createSSRApp, h, nextTick, shallowReactive, type Component, type VNode } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { areaControlsContract, areaServerContract, type SlottedName } from '../../core/test-support/area-controls-contract.js'
import { ContextMenu } from '../src/context-menu.js'
import { HoverCard } from '../src/hover-card.js'
import { Menubar } from '../src/menubar.js'
import { RangeSlider } from '../src/range-slider.js'
import { Splitter } from '../src/splitter.js'

function makeMount<P extends object>(component: Component, slots?: Record<string, () => VNode | VNode[]>) {
  return async (initial: P, parent: HTMLElement = document.body) => {
    const container = document.createElement('div')
    parent.append(container)
    const state = shallowReactive({ ...initial })
    const app = createApp({ render: () => h(component, { ...state }, slots) })
    app.mount(container)
    const flush = async () => { await nextTick(); await nextTick() }
    await flush()
    return {
      container,
      flush,
      destroy: () => app.unmount(),
      async update(next: Partial<P>) { Object.assign(state, next); await flush() },
    }
  }
}

const slots = {
  Splitter: { start: () => h('a', { href: '#files' }, 'Files'), end: () => h('p', 'Editor') },
  HoverCard: { default: () => h('a', { href: '#olena' }, 'Olena'), content: () => h('button', { type: 'button' }, 'Write') },
  ContextMenu: { default: () => [h('button', { type: 'button', 'data-row': '7' }, 'Report'), h('input', { 'aria-label': 'Note' })] },
}
areaControlsContract('Vue', {
  Splitter: makeMount(Splitter, slots.Splitter),
  HoverCard: makeMount(HoverCard, slots.HoverCard),
  ContextMenu: makeMount(ContextMenu, slots.ContextMenu),
  RangeSlider: makeMount(RangeSlider),
  Menubar: makeMount(Menubar),
})

const components: Record<SlottedName, Component> = { Splitter, HoverCard, ContextMenu }
const page = (name: SlottedName, props: object) => createSSRApp({ render: () => h(components[name], props, slots[name]) })
areaServerContract('Vue', {
  render: (name, props) => renderToString(page(name, props)),
  async hydrate(container, name, props) {
    const app = page(name, props)
    app.mount(container)
    return { flush: () => nextTick(), destroy: () => app.unmount() }
  },
})
