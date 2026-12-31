import { act, StrictMode, type ReactElement } from 'react'
import { createRoot, hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { areaControlsContract, areaServerContract, type SlottedName } from '../../core/test-support/area-controls-contract.js'
import { ContextMenu } from '../src/context-menu.js'
import { HoverCard } from '../src/hover-card.js'
import { Menubar } from '../src/menubar.js'
import { RangeSlider } from '../src/range-slider.js'
import { Splitter } from '../src/splitter.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try { await act(fn) } finally { delete testGlobal.IS_REACT_ACT_ENVIRONMENT }
}

function makeMount<P extends object>(render: (props: P) => ReactElement) {
  return async (initial: P, parent: HTMLElement = document.body) => {
    const container = document.createElement('div')
    parent.append(container)
    const root = createRoot(container)
    let current = initial
    const draw = () => runAct(async () => { root.render(<StrictMode>{render(current)}</StrictMode>) })
    await draw()
    return {
      container,
      flush: () => runAct(async () => { await Promise.resolve() }),
      update: async (next: Partial<P>) => { current = { ...current, ...next }; await draw() },
      destroy: () => runAct(async () => { root.unmount() }),
    }
  }
}

areaControlsContract('React', {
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

areaServerContract('React', {
  render: (name, props) => renderToString(<StrictMode>{slotted(name, props)}</StrictMode>),
  async hydrate(container, name, props) {
    let root!: Root
    await runAct(async () => { root = hydrateRoot(container, <StrictMode>{slotted(name, props)}</StrictMode>) })
    return { flush: async () => {}, destroy: () => runAct(async () => { root.unmount() }) }
  },
})
