import { createSignal, flush as flushSolid } from 'solid-js'
import { render, type JSX } from '@solidjs/web'
import { areaControlsContract } from '../../core/test-support/area-controls-contract.js'
import { ContextMenu } from '../src/context-menu.js'
import { HoverCard } from '../src/hover-card.js'
import { Menubar } from '../src/menubar.js'
import { RangeSlider } from '../src/range-slider.js'
import { Splitter } from '../src/splitter.js'

function makeMount<P extends object>(view: (getProps: () => P) => JSX.Element) {
  return async (initial: P, parent: HTMLElement = document.body) => {
    const container = document.createElement('div')
    parent.append(container)
    const [props, setProps] = createSignal<{ value: P }>({ value: initial })
    const destroy = render(() => view(() => props().value), container)
    const flush = async () => { flushSolid(); await Promise.resolve(); await Promise.resolve() }
    await flush()
    return {
      container,
      flush,
      destroy,
      async update(next: Partial<P>) { setProps(prev => ({ value: { ...prev.value, ...next } })); await flush() },
    }
  }
}

areaControlsContract('Solid', {
  Splitter: makeMount(getProps => <Splitter {...getProps()} start={<a href="#files">Files</a>} end={<p>Editor</p>} />),
  HoverCard: makeMount(getProps => <HoverCard {...getProps()} content={<button type="button">Write</button>}><a href="#olena">Olena</a></HoverCard>),
  ContextMenu: makeMount(getProps => <ContextMenu {...getProps()}><button type="button" data-row="7">Report</button><input aria-label="Note" /></ContextMenu>),
  RangeSlider: makeMount(getProps => <RangeSlider {...getProps()} />),
  Menubar: makeMount(getProps => <Menubar {...getProps()} />),
})
