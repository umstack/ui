import { createRoot } from '@remix-run/component'
import { renderToString } from '@remix-run/component/server'
import { areaControlsContract, areaServerContract, type SlottedName } from '../../../core/test-support/area-controls-contract.js'
import { ContextMenu } from '../context-menu.js'
import { HoverCard } from '../hover-card.js'
import { Menubar } from '../menubar.js'
import { RangeSlider } from '../range-slider.js'
import { Splitter } from '../splitter.js'

function makeMount<P extends object>(render: (props: P) => ReturnType<typeof RangeSlider> extends () => infer R ? R : never) {
  return async (initial: P, parent: HTMLElement = document.body) => {
    const container = document.createElement('div')
    parent.append(container)
    const root = createRoot(container)
    let current = initial
    const draw = () => { root.render(render(current)); root.flush() }
    const flush = async () => { await Promise.resolve(); root.flush(); await Promise.resolve() }
    draw()
    return {
      container,
      flush,
      destroy: () => root.dispose(),
      async update(next: Partial<P>) {
        current = { ...current, ...next }
        draw()
        await flush()
      },
    }
  }
}

areaControlsContract('Remix', {
  Splitter: makeMount(props => <Splitter {...props} start={<a href="#files">Files</a>} end={<p>Editor</p>} />),
  HoverCard: makeMount(props => <HoverCard {...props} content={<button type="button">Write</button>}><a href="#olena">Olena</a></HoverCard>),
  ContextMenu: makeMount(props => <ContextMenu {...props}><button type="button" data-row="7">Report</button><input aria-label="Note" /></ContextMenu>),
  RangeSlider: makeMount(props => <RangeSlider {...props} />),
  Menubar: makeMount(props => <Menubar {...props} />),
})

const slotted = (name: SlottedName, props: any) => {
  if (name === 'Splitter') return <Splitter {...props} start={<a href="#files">Files</a>} end={<p>Editor</p>} />
  if (name === 'HoverCard') return <HoverCard {...props} content={<button type="button">Write</button>}><a href="#olena">Olena</a></HoverCard>
  return <ContextMenu {...props}><button type="button">Report</button><input aria-label="Note" /></ContextMenu>
}

areaServerContract('Remix', {
  render: (name, props) => renderToString(slotted(name, props)),
  async hydrate(container, name, props) {
    const root = createRoot(container)
    root.render(slotted(name, props))
    root.flush()
    return { flush: async () => { await Promise.resolve(); root.flush() }, destroy: () => root.dispose() }
  },
})
