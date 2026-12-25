import { act, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, it } from 'vitest'
import {
  LAYOUT_GROUP_PROPS,
  layoutGroupContract,
  type LayoutGroupCallbacks,
  type LayoutGroupProps,
} from '../../core/test-support/layout-group-contract.js'
import { OverflowList } from '../src/overflow-list.js'
import { ContainerVisibility } from '../src/container-visibility.js'
import { StickySection } from '../src/sticky-section.js'
import { Masonry } from '../src/masonry.js'
import { SplitTabs } from '../src/split-tabs.js'
import { SnapRow } from '../src/snap-row.js'
import { AutoHideHeader } from '../src/auto-hide-header.js'
import { Heading, Text } from '../src/typography.js'
import { VisuallyHidden } from '../src/visually-hidden.js'

function LayoutGroupDemo({ callbacks, props }: { callbacks: LayoutGroupCallbacks; props: LayoutGroupProps }) {
  return (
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
      <div id="auto-hide-scroller" style={{ overflowY: 'auto', height: 200 }}>
        <AutoHideHeader
          scrollTarget="nearest"
          threshold={40}
          delta={8}
          bordered
          onHiddenChange={callbacks.onHeaderHiddenChange}
        >
          <button id="auto-hide-action" type="button">Menu</button>
        </AutoHideHeader>
        <div style={{ height: 600 }}>Scrollable content</div>
      </div>
      <Text as="span" size="lg" weight="semibold" tone="primary" clamp={2}>Body copy</Text>
      <Text as="label" htmlFor="split-input-start">Draft</Text>
      <Heading level={3} size="3xl">Visual display heading</Heading>
      <Heading level={2}>Default h2</Heading>
      <VisuallyHidden>Screen reader status</VisuallyHidden>
      <VisuallyHidden focusable>
        <a id="vh-skip" href="#main">Skip to content</a>
      </VisuallyHidden>
    </div>
  )
}

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await act(fn)
  } finally {
    delete testGlobal.IS_REACT_ACT_ENVIRONMENT
  }
}

layoutGroupContract('React', async (host, callbacks) => {
  const root = createRoot(host)
  let props = LAYOUT_GROUP_PROPS
  const update = (next: Partial<LayoutGroupProps>) => runAct(async () => {
    props = { ...props, ...next }
    root.render(
      <StrictMode>
        <LayoutGroupDemo callbacks={callbacks} props={props} />
      </StrictMode>,
    )
  })
  await update({})
  return {
    update,
    flush: () => runAct(async () => {
      await Promise.resolve()
    }),
    destroy: () => runAct(async () => {
      root.unmount()
    }),
  }
})

it('renders all layout group components cleanly via React renderToString', () => {
  const html = renderToString(
    <LayoutGroupDemo
      props={LAYOUT_GROUP_PROPS}
      callbacks={{
        onOverflowSelect: () => {},
        onSplitChange: () => {},
        onSnapChange: () => {},
        onHeaderHiddenChange: () => {},
      }}
    />,
  )
  expect(html).toContain('overflow-list')
  expect(html).toContain('+3')
  expect(html).toContain('container-visibility')
  expect(html).toContain('sticky-section')
  expect(html).toContain('masonry')
  expect(html).toContain('split-tabs')
  expect(html).toContain('snap-row')
  expect(html).toContain('auto-hide-header')
  expect(html).toContain('typography-heading')
  expect(html).toContain('visually-hidden')
})
