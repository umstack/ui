import { createRoot } from '@remix-run/component'
import {
  LAYOUT_GROUP_PROPS,
  layoutGroupContract,
  type LayoutGroupProps,
} from '../../../core/test-support/layout-group-contract.js'
import { OverflowList } from '../overflow-list.js'
import { ContainerVisibility } from '../container-visibility.js'
import { StickySection } from '../sticky-section.js'
import { Masonry } from '../masonry.js'
import { SplitTabs } from '../split-tabs.js'
import { SnapRow } from '../snap-row.js'
import { AutoHideHeader } from '../auto-hide-header.js'
import { Heading, Text } from '../typography.js'
import { VisuallyHidden } from '../visually-hidden.js'

layoutGroupContract('Remix', (host, callbacks) => {
  const root = createRoot(host)
  const render = (props: LayoutGroupProps) => root.render(
    <div>
      <OverflowList
        label="Topics"
        items={props.overflowItems}
        maxVisible={2}
        onSelect={callbacks.onOverflowSelect}
      />
      <ContainerVisibility above="md">
        <span id="cv-preset">Wide preset</span>
      </ContainerVisibility>
      <ContainerVisibility minWidth={props.visibilityMinWidth}>
        <span id="cv-custom">Custom threshold</span>
      </ContainerVisibility>
      <StickySection
        label="Syllabus"
        maxHeight={260}
        scrollMargin={8}
        bordered
        header="Course header"
        footer="Course footer"
      >
        <button id="sticky-body-btn" type="button">Focus me</button>
      </StickySection>
      <Masonry columns={3} gap={16} rowUnit={props.masonryRowUnit}>
        <article data-card="1"><button type="button">Card 1</button></article>
        <article data-card="2"><button type="button">Card 2</button></article>
        <article data-card="3"><button type="button">Card 3</button></article>
      </Masonry>
      <SplitTabs
        startLabel="Editor"
        endLabel="Preview"
        label="Workspace"
        defaultActiveSide="start"
        breakpoint={props.splitBreakpoint}
        onActiveSideChange={callbacks.onSplitChange}
        start={<input id="split-input-start" />}
        end={<input id="split-input-end" />}
      />
      <SnapRow label="Featured courses" itemWidth={240} gap={props.snapGap} index={props.snapIndex} onIndexChange={callbacks.onSnapChange}>
        <div>Card 1</div>
        <div>Card 2</div>
        <div>Card 3</div>
        <div>Card 4</div>
      </SnapRow>
      <div id="auto-hide-scroller" style={{ overflowY: 'auto', height: '200px' }}>
        <AutoHideHeader
          scrollTarget="nearest"
          threshold={40}
          delta={8}
          bordered
          onHiddenChange={callbacks.onHeaderHiddenChange}
        >
          <button id="auto-hide-action" type="button">Menu</button>
        </AutoHideHeader>
        <div style={{ height: '600px' }}>Scrollable content</div>
      </div>
      <Text as="span" size="lg" weight="semibold" tone="primary" clamp={2}>Body copy</Text>
      <Text as="label" for="split-input-start">Draft</Text>
      <Heading level={3} size="3xl">Visual display heading</Heading>
      <Heading level={2}>Default h2</Heading>
      <VisuallyHidden>Screen reader status</VisuallyHidden>
      <VisuallyHidden focusable>
        <a id="vh-skip" href="#main">Skip to content</a>
      </VisuallyHidden>
    </div>,
  )
  let props = LAYOUT_GROUP_PROPS
  render(props)
  root.flush()
  return {
    update: next => { props = { ...props, ...next }; render(props); root.flush() },
    flush: async () => { await Promise.resolve(); root.flush() },
    destroy: () => root.dispose(),
  }
})
