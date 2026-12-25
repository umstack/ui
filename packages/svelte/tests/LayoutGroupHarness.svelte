<script lang="ts">
  import type { Readable } from 'svelte/store'
  import {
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

  let {
    onOverflowSelect,
    onSplitChange,
    onSnapChange,
    onHeaderHiddenChange,
    values,
  }: LayoutGroupCallbacks & { values: Readable<LayoutGroupProps> } = $props()
</script>

<div>
  <OverflowList
    label="Topics"
    items={$values.overflowItems}
    maxVisible={2}
    onSelect={onOverflowSelect}
  />
  <ContainerVisibility above="md">
    <span id="cv-preset">Wide preset</span>
  </ContainerVisibility>
  <ContainerVisibility minWidth={$values.visibilityMinWidth}>
    <span id="cv-custom">Custom threshold</span>
  </ContainerVisibility>
  <StickySection label="Syllabus" maxHeight={260} scrollMargin={8} bordered>
    {#snippet header()}Course header{/snippet}
    <button id="sticky-body-btn" type="button">Focus me</button>
    {#snippet footer()}Course footer{/snippet}
  </StickySection>
  <Masonry columns={3} gap={16} rowUnit={$values.masonryRowUnit}>
    <article data-card="1"><button type="button">Card 1</button></article>
    <article data-card="2"><button type="button">Card 2</button></article>
    <article data-card="3"><button type="button">Card 3</button></article>
  </Masonry>
  <SplitTabs
    startLabel="Editor"
    endLabel="Preview"
    label="Workspace"
    defaultActiveSide="start"
    breakpoint={$values.splitBreakpoint}
    onActiveSideChange={onSplitChange}
  >
    {#snippet start()}<input id="split-input-start" />{/snippet}
    {#snippet end()}<input id="split-input-end" />{/snippet}
  </SplitTabs>
  <SnapRow label="Featured courses" itemWidth={240} gap={$values.snapGap} index={$values.snapIndex} onIndexChange={onSnapChange}>
    <div>Card 1</div>
    <div>Card 2</div>
    <div>Card 3</div>
    <div>Card 4</div>
  </SnapRow>
  <div id="auto-hide-scroller" style="overflow-y:auto;height:200px">
    <AutoHideHeader
      scrollTarget="nearest"
      threshold={40}
      delta={8}
      bordered
      onHiddenChange={onHeaderHiddenChange}
    >
      <button id="auto-hide-action" type="button">Menu</button>
    </AutoHideHeader>
    <div style="height:600px">Scrollable content</div>
  </div>
  <Text as="span" size="lg" weight="semibold" tone="primary" clamp={2}>Body copy</Text>
  <Text as="label" for="split-input-start">Draft</Text>
  <Heading level={3} size="3xl">Visual display heading</Heading>
  <Heading level={2}>Default h2</Heading>
  <VisuallyHidden>Screen reader status</VisuallyHidden>
  <VisuallyHidden focusable><a id="vh-skip" href="#main">Skip to content</a></VisuallyHidden>
</div>
