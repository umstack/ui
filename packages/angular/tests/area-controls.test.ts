import '@angular/compiler'
import { Component, createComponent, PLATFORM_ID, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { vi } from 'vitest'
import type { ContextMenuOptions, HoverCardOptions, MenubarOptions, RangeSliderOptions, SplitterOptions } from '@umstack/core'
import { areaControlsContract, areaServerContract } from '../../core/test-support/area-controls-contract.js'
import { UmContextMenu } from '../dist/context-menu.js'
import { UmHoverCard } from '../dist/hover-card.js'
import { UmMenubar } from '../dist/menubar.js'
import { UmRangeSlider } from '../dist/range-slider.js'
import { UmSplitter } from '../dist/splitter.js'

function makeHostMount<P extends object, H extends { props: ReturnType<typeof signal<P>> }>(HostClass: new () => H, platform = 'browser') {
  return async (initial: P, parent: HTMLElement = document.body) => {
    const app = await createApplication({ providers: [provideZonelessChangeDetection(), { provide: PLATFORM_ID, useValue: platform }] })
    // Angular creates an application in this mode only with the platform of its server package.
    if (platform === 'server') vi.stubGlobal('ngServerMode', true)
    const container = document.createElement('div')
    parent.append(container)
    const ref = createComponent(HostClass, { environmentInjector: app.injector, hostElement: container })
    ref.instance.props.set(initial)
    app.attachView(ref.hostView)
    const flush = async () => { app.tick(); await Promise.resolve(); app.tick() }
    await flush()
    return {
      container,
      flush,
      async update(next: Partial<P>) { ref.instance.props.update(current => ({ ...current, ...next })); await flush() },
      destroy() { ref.destroy(); app.destroy() },
    }
  }
}

class SplitterHost { readonly props = signal<SplitterOptions>({}) }
Component({
  standalone: true, imports: [UmSplitter],
  template: `<um-splitter [orientation]="props().orientation" [size]="props().size" [defaultSize]="props().defaultSize" [minSize]="props().minSize" [maxSize]="props().maxSize" [step]="props().step" [collapsible]="props().collapsible" [disabled]="props().disabled" [label]="props().label" [labels]="props().labels" (sizeChange)="props().onSizeChange?.($event)" (sizeCommit)="props().onSizeCommit?.($event)"><a start href="#files">Files</a><p end>Editor</p></um-splitter>`,
})(SplitterHost)

class HoverCardHost { readonly props = signal<HoverCardOptions>({}) }
Component({
  standalone: true, imports: [UmHoverCard],
  template: `<um-hover-card [open]="props().open" [defaultOpen]="props().defaultOpen" [placement]="props().placement" [openDelay]="props().openDelay" [closeDelay]="props().closeDelay" [disabled]="props().disabled" [label]="props().label" [labels]="props().labels" (openChange)="props().onOpenChange?.($event)"><a href="#olena">Olena</a><button content type="button">Write</button></um-hover-card>`,
})(HoverCardHost)

class ContextMenuHost { readonly props = signal<ContextMenuOptions>({ items: [] }) }
Component({
  standalone: true, imports: [UmContextMenu],
  template: `<um-context-menu [items]="props().items" [label]="props().label" [disabled]="props().disabled" [labels]="props().labels" (action)="props().onAction?.($event)" (openChange)="props().onOpenChange?.($event)"><button type="button" data-row="7">Report</button><input aria-label="Note" /></um-context-menu>`,
})(ContextMenuHost)

class RangeSliderHost { readonly props = signal<RangeSliderOptions>({}) }
Component({
  standalone: true, imports: [UmRangeSlider],
  template: `<um-range-slider [value]="props().value" [defaultValue]="props().defaultValue" [min]="props().min" [max]="props().max" [step]="props().step" [minDistance]="props().minDistance" [startName]="props().startName" [endName]="props().endName" [label]="props().label" [description]="props().description" [showValue]="props().showValue" [formatOptions]="props().formatOptions" [color]="props().color" [size]="props().size" [disabled]="props().disabled" [locale]="props().locale" [labels]="props().labels" (valueChange)="props().onValueChange?.($event)" (valueCommit)="props().onValueCommit?.($event)" [ariaLabel]="props()['aria-label']" [ariaLabelledby]="props()['aria-labelledby']" [ariaDescribedby]="props()['aria-describedby']"></um-range-slider>`,
})(RangeSliderHost)
class MenubarHost { readonly props = signal<MenubarOptions>({ items: [] }) }
Component({
  standalone: true, imports: [UmMenubar],
  template: `<um-menubar [items]="props().items" [label]="props().label" [labels]="props().labels" (action)="props().onAction?.($event)" (openChange)="props().onOpenChange?.($event)" />`,
})(MenubarHost)

areaControlsContract('Angular', {
  Splitter: makeHostMount(SplitterHost),
  HoverCard: makeHostMount(HoverCardHost),
  ContextMenu: makeHostMount(ContextMenuHost),
  RangeSlider: makeHostMount(RangeSliderHost),
  Menubar: makeHostMount(MenubarHost),
})

const hosts = { Splitter: SplitterHost, HoverCard: HoverCardHost, ContextMenu: ContextMenuHost }
areaServerContract('Angular', {
  // What @angular/platform-server does, which this workspace does not install.
  serverHasDocument: true,
  async render(name, props) {
    const { container, destroy } = await makeHostMount(hosts[name] as never, 'server')(props)
    const html = container.innerHTML
    destroy()
    container.remove()
    vi.unstubAllGlobals()
    return html
  },
})
