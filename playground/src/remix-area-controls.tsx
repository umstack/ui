import { createRoot } from '@remix-run/component'
import { ContextMenu } from '@umstack/remix/context-menu'
import { EditableText } from '@umstack/remix/editable-text'
import { HoverCard } from '@umstack/remix/hover-card'
import { Menubar } from '@umstack/remix/menubar'
import { RangeSlider } from '@umstack/remix/range-slider'
import { Splitter } from '@umstack/remix/splitter'
import { areaControlsData, saveCourseName } from './area-controls-data'
import { getContentLocale } from './i18n'

export type AreaControl = 'context-menu' | 'editable-text' | 'hover-card' | 'menubar' | 'range-slider' | 'splitter'

function view(kind: AreaControl) {
  const locale = getContentLocale()
  const { editable, range, splitter, card, menu, menubar } = areaControlsData[locale]
  if (kind === 'editable-text') return <EditableText label={editable.label} description={editable.description} defaultValue={editable.value} required onSave={value => saveCourseName(locale, value)} />
  if (kind === 'range-slider') return <RangeSlider {...range} max={5000} step={100} defaultValue={[1000, 3000]} showValue />
  if (kind === 'splitter') return <Splitter label={splitter.label} defaultSize={35} start={<strong>{splitter.courses.join(', ')}</strong>} end={<p>{splitter.text}</p>} />
  if (kind === 'hover-card') return <p>{card.before} <HoverCard label={card.label} content={<span>{card.role}. {card.place}.</span>}><a href="#hover-card">{card.name}</a></HoverCard></p>
  if (kind === 'menubar') return <Menubar {...menubar} />
  return <ContextMenu label={menu.label} items={menu.items}><button type="button">{menu.files[0]}</button></ContextMenu>
}

export function mountRemixAreaControl(container: HTMLElement, kind: AreaControl): () => void {
  const root = createRoot(container)
  root.render(view(kind))
  return () => root.dispose()
}
