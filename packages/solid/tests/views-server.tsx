import { renderToString } from '@solidjs/web'
import type { JSX } from '@solidjs/web'
import type { SlottedName } from '../../core/test-support/area-controls-contract.js'
import { ContextMenu } from '../src/context-menu.js'
import { HoverCard } from '../src/hover-card.js'
import { Splitter } from '../src/splitter.js'
import * as views from './views.js'

/** Runs in Vite's server build, where Solid writes strings instead of elements. */
export function renderViewComponent(name: keyof typeof views, props: object): string {
  const View = views[name] as (props: object) => JSX.Element
  return renderToString(() => <View {...props} />)
}

const slotted = (name: SlottedName, props: any) => {
  if (name === 'Splitter') return <Splitter {...props} start={<a href="#files">Files</a>} end={<p>Editor</p>} />
  if (name === 'HoverCard') return <HoverCard {...props} content={<button type="button">Write</button>}><a href="#olena">Olena</a></HoverCard>
  return <ContextMenu {...props}><button type="button">Report</button><input aria-label="Note" /></ContextMenu>
}

export const renderSlotted = (name: SlottedName, props: object): string => renderToString(() => slotted(name, props))
