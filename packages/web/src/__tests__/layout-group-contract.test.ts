import '../register.js'
import type { OverflowListItem, SplitSide } from '@umstack/core'
import { LAYOUT_GROUP_OVERFLOW_ITEMS, layoutGroupContract } from '../../../core/test-support/layout-group-contract.js'
import type { UmOverflowList } from '../elements/um-overflow-list.js'

layoutGroupContract('Web', (host, { onOverflowSelect, onSplitChange, onSnapChange, onHeaderHiddenChange }) => {
  host.innerHTML = `
    <um-overflow-list label="Topics" max-visible="2"></um-overflow-list>
    <um-container-visibility above="md"><span id="cv-preset">Wide preset</span></um-container-visibility>
    <um-container-visibility min-width="500"><span id="cv-custom">Custom threshold</span></um-container-visibility>
    <um-sticky-section label="Syllabus" max-height="260" scroll-margin="8" bordered>
      <span slot="header">Course header</span>
      <button id="sticky-body-btn" type="button">Focus me</button>
      <span slot="footer">Course footer</span>
    </um-sticky-section>
    <um-masonry columns="3" gap="16">
      <article data-card="1"><button type="button">Card 1</button></article>
      <article data-card="2"><button type="button">Card 2</button></article>
      <article data-card="3"><button type="button">Card 3</button></article>
    </um-masonry>
    <um-split-tabs start-label="Editor" end-label="Preview" label="Workspace" default-active-side="start">
      <input id="split-input-start" />
      <input slot="end" id="split-input-end" />
    </um-split-tabs>
    <um-snap-row label="Featured courses" item-width="240" gap="12">
      <div>Card 1</div><div>Card 2</div><div>Card 3</div><div>Card 4</div>
    </um-snap-row>
    <div id="auto-hide-scroller" style="overflow-y:auto;height:200px">
      <um-auto-hide-header scroll-target="nearest" threshold="40" delta="8" bordered>
        <button id="auto-hide-action" type="button">Menu</button>
      </um-auto-hide-header>
      <div style="height:600px">Scrollable content</div>
    </div>
    <um-text as="span" size="lg" weight="semibold" tone="primary" clamp="2">Body copy</um-text>
    <um-text as="label" for="split-input-start">Draft</um-text>
    <um-heading level="3" size="3xl">Visual display heading</um-heading>
    <um-heading level="2">Default h2</um-heading>
    <um-visually-hidden>Screen reader status</um-visually-hidden>
    <um-visually-hidden focusable><a id="vh-skip" href="#main">Skip to content</a></um-visually-hidden>
  `

  const overflow = host.querySelector<UmOverflowList>('um-overflow-list')!
  overflow.items = [...LAYOUT_GROUP_OVERFLOW_ITEMS]
  overflow.addEventListener('um-select', event => {
    const detail = (event as CustomEvent<{ key: string; item: OverflowListItem }>).detail
    onOverflowSelect(detail.key, detail.item)
  })

  host.querySelector('um-split-tabs')!.addEventListener('um-change', event => {
    onSplitChange((event as CustomEvent<{ activeSide: SplitSide }>).detail.activeSide)
  })
  host.querySelector('um-snap-row')!.addEventListener('um-change', event => {
    onSnapChange((event as CustomEvent<{ index: number }>).detail.index)
  })
  host.querySelector('um-auto-hide-header')!.addEventListener('um-hidden-change', event => {
    onHeaderHiddenChange((event as CustomEvent<{ hidden: boolean }>).detail.hidden)
  })

  const attributes = {
    visibilityMinWidth: ['um-container-visibility[min-width]', 'min-width'],
    masonryRowUnit: ['um-masonry', 'row-unit'],
    splitBreakpoint: ['um-split-tabs', 'breakpoint'],
    snapGap: ['um-snap-row', 'gap'],
    snapIndex: ['um-snap-row', 'index'],
  } as const
  return {
    update({ overflowItems, ...props }) {
      if (overflowItems) overflow.items = overflowItems
      for (const [name, value] of Object.entries(props) as [keyof typeof attributes, string | number][]) {
        const [tag, attribute] = attributes[name]
        host.querySelector(tag)!.setAttribute(attribute, String(value))
      }
    },
    flush: () => Promise.resolve(),
    destroy: () => { host.replaceChildren() },
  }
})
