import '@angular/compiler'
import {
  Component,
  createComponent,
  provideZonelessChangeDetection,
  signal,
} from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import type { OverflowListItem, SplitSide } from '@umstack/core'
import {
  LAYOUT_GROUP_PROPS,
  layoutGroupContract,
  type LayoutGroupCallbacks,
} from '../../core/test-support/layout-group-contract.js'
import { UmOverflowList } from '../dist/overflow-list.js'
import { UmContainerVisibility } from '../dist/container-visibility.js'
import { UmStickySection } from '../dist/sticky-section.js'
import { UmMasonry } from '../dist/masonry.js'
import { UmSplitTabs } from '../dist/split-tabs.js'
import { UmSnapRow } from '../dist/snap-row.js'
import { UmAutoHideHeader } from '../dist/auto-hide-header.js'
import { UmHeading, UmText } from '../dist/typography.js'
import { UmVisuallyHidden } from '../dist/visually-hidden.js'

layoutGroupContract('Angular', async (host, callbacks: LayoutGroupCallbacks) => {
  const props = signal(LAYOUT_GROUP_PROPS)
  class LayoutGroupExample {
    readonly props = props
    onOverflowSelect(event: { key: string; item: OverflowListItem }): void {
      callbacks.onOverflowSelect(event.key, event.item)
    }
    onSplitChange(side: SplitSide): void {
      callbacks.onSplitChange(side)
    }
    onSnapChange(index: number): void {
      callbacks.onSnapChange(index)
    }
    onHeaderHiddenChange(hidden: boolean): void {
      callbacks.onHeaderHiddenChange(hidden)
    }
  }

  Component({
    standalone: true,
    imports: [
      UmOverflowList,
      UmContainerVisibility,
      UmStickySection,
      UmMasonry,
      UmSplitTabs,
      UmSnapRow,
      UmAutoHideHeader,
      UmText,
      UmHeading,
      UmVisuallyHidden,
    ],
    template: `
      <um-overflow-list
        label="Topics"
        [items]="props().overflowItems"
        [maxVisible]="2"
        (itemSelect)="onOverflowSelect($event)"
      />
      <um-container-visibility above="md">
        <span id="cv-preset">Wide preset</span>
      </um-container-visibility>
      <um-container-visibility [minWidth]="props().visibilityMinWidth">
        <span id="cv-custom">Custom threshold</span>
      </um-container-visibility>
      <um-sticky-section label="Syllabus" [maxHeight]="260" [scrollMargin]="8" [bordered]="true">
        <span header>Course header</span>
        <button id="sticky-body-btn" type="button">Focus me</button>
        <span footer>Course footer</span>
      </um-sticky-section>
      <um-masonry [columns]="3" [gap]="16" [rowUnit]="props().masonryRowUnit">
        <article data-card="1"><button type="button">Card 1</button></article>
        <article data-card="2"><button type="button">Card 2</button></article>
        <article data-card="3"><button type="button">Card 3</button></article>
      </um-masonry>
      <um-split-tabs
        startLabel="Editor"
        endLabel="Preview"
        label="Workspace"
        defaultActiveSide="start"
        [breakpoint]="props().splitBreakpoint"
        (activeSideChange)="onSplitChange($event)"
      >
        <input start id="split-input-start" />
        <input end id="split-input-end" />
      </um-split-tabs>
      <um-snap-row
        label="Featured courses"
        [itemWidth]="240"
        [gap]="props().snapGap"
        [index]="props().snapIndex"
        (indexChange)="onSnapChange($event)"
      >
        <div>Card 1</div>
        <div>Card 2</div>
        <div>Card 3</div>
        <div>Card 4</div>
      </um-snap-row>
      <div id="auto-hide-scroller" style="overflow-y:auto;height:200px">
        <um-auto-hide-header
          scrollTarget="nearest"
          [threshold]="40"
          [delta]="8"
          [bordered]="true"
          (hiddenChange)="onHeaderHiddenChange($event)"
        >
          <button id="auto-hide-action" type="button">Menu</button>
        </um-auto-hide-header>
        <div style="height:600px">Scrollable content</div>
      </div>
      <um-text as="span" size="lg" weight="semibold" tone="primary" [clamp]="2">Body copy</um-text>
      <um-text as="label" for="split-input-start">Draft</um-text>
      <um-heading [level]="3" size="3xl">Visual display heading</um-heading>
      <um-heading [level]="2">Default h2</um-heading>
      <um-visually-hidden>Screen reader status</um-visually-hidden>
      <um-visually-hidden [focusable]="true">
        <a id="vh-skip" href="#main">Skip to content</a>
      </um-visually-hidden>
    `,
  })(LayoutGroupExample)

  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const ref = createComponent(LayoutGroupExample, { environmentInjector: app.injector, hostElement: host })
  app.attachView(ref.hostView)
  return {
    update(next) { props.update(current => ({ ...current, ...next })) },
    async flush() {
      app.tick()
      await Promise.resolve()
      app.tick()
    },
    destroy() {
      ref.destroy()
      app.destroy()
    },
  }
})
