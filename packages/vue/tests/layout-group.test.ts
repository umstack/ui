import { createApp, h, nextTick, shallowReactive } from 'vue'
import {
  LAYOUT_GROUP_PROPS,
  layoutGroupContract,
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

layoutGroupContract('Vue', (host, callbacks) => {
  const props = shallowReactive({ ...LAYOUT_GROUP_PROPS })
  const app = createApp({
    render: () => h('div', [
      h(OverflowList, {
        label: 'Topics',
        items: props.overflowItems,
        maxVisible: 2,
        onSelect: callbacks.onOverflowSelect,
      }),
      h(ContainerVisibility, { above: 'md' }, { default: () => h('span', { id: 'cv-preset' }, 'Wide preset') }),
      h(ContainerVisibility, { minWidth: props.visibilityMinWidth }, { default: () => h('span', { id: 'cv-custom' }, 'Custom threshold') }),
      h(StickySection, { label: 'Syllabus', maxHeight: 260, scrollMargin: 8, bordered: true }, {
        header: () => 'Course header',
        default: () => h('button', { id: 'sticky-body-btn', type: 'button' }, 'Focus me'),
        footer: () => 'Course footer',
      }),
      h(Masonry, { columns: 3, gap: 16, rowUnit: props.masonryRowUnit }, {
        default: () => [
          h('article', { 'data-card': '1' }, [h('button', { type: 'button' }, 'Card 1')]),
          h('article', { 'data-card': '2' }, [h('button', { type: 'button' }, 'Card 2')]),
          h('article', { 'data-card': '3' }, [h('button', { type: 'button' }, 'Card 3')]),
        ],
      }),
      h(SplitTabs, {
        startLabel: 'Editor',
        endLabel: 'Preview',
        label: 'Workspace',
        defaultActiveSide: 'start',
        breakpoint: props.splitBreakpoint,
        onActiveSideChange: callbacks.onSplitChange,
      }, {
        start: () => h('input', { id: 'split-input-start' }),
        end: () => h('input', { id: 'split-input-end' }),
      }),
      h(SnapRow, {
        label: 'Featured courses',
        itemWidth: 240,
        gap: props.snapGap,
        index: props.snapIndex,
        onIndexChange: callbacks.onSnapChange,
      }, {
        default: () => [
          h('div', 'Card 1'),
          h('div', 'Card 2'),
          h('div', 'Card 3'),
          h('div', 'Card 4'),
        ],
      }),
      h('div', { id: 'auto-hide-scroller', style: 'overflow-y:auto;height:200px' }, [
        h(AutoHideHeader, {
          scrollTarget: 'nearest',
          threshold: 40,
          delta: 8,
          bordered: true,
          onHiddenChange: callbacks.onHeaderHiddenChange,
        }, {
          default: () => h('button', { id: 'auto-hide-action', type: 'button' }, 'Menu'),
        }),
        h('div', { style: 'height:600px' }, 'Scrollable content'),
      ]),
      h(Text, { as: 'span', size: 'lg', weight: 'semibold', tone: 'primary', clamp: 2 }, { default: () => 'Body copy' }),
      h(Text, { as: 'label', for: 'split-input-start' }, { default: () => 'Draft' }),
      h(Heading, { level: 3, size: '3xl' }, { default: () => 'Visual display heading' }),
      h(Heading, { level: 2 }, { default: () => 'Default h2' }),
      h(VisuallyHidden, {}, { default: () => 'Screen reader status' }),
      h(VisuallyHidden, { focusable: true }, { default: () => h('a', { id: 'vh-skip', href: '#main' }, 'Skip to content') }),
    ]),
  })
  app.mount(host)
  return { update: next => { Object.assign(props, next) }, flush: nextTick, destroy: () => app.unmount() }
})
