import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import type { RichSelectOptions, VirtualTableOptions } from '@umstack/core'
import { richSelectContract } from '../../core/test-support/rich-select-contract.js'
import { virtualTableContract } from '../../core/test-support/virtual-table-contract.js'
import { UmRichSelect } from '../dist/rich-select.js'
import { UmVirtualTable } from '../dist/virtual-table.js'

function makeHostMount<P extends object, H extends { props: ReturnType<typeof signal<P>> }>(HostClass: new () => H) {
  return async (initial: P, parent: HTMLElement = document.body) => {
    const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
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

class RichSelectHost { readonly props = signal<RichSelectOptions>({ options: [] }) }
Component({
  standalone: true, imports: [UmRichSelect],
  template: `<um-rich-select [options]="props().options" [selectionMode]="props().selectionMode" [selectedKeys]="props().selectedKeys" [defaultSelectedKeys]="props().defaultSelectedKeys" [searchable]="props().searchable" [clearable]="props().clearable" [maxShown]="props().maxShown" [loading]="props().loading" [name]="props().name" [label]="props().label" [placeholder]="props().placeholder" [description]="props().description" [errorMessage]="props().errorMessage" [required]="props().required" [disabled]="props().disabled" [readOnly]="props().readOnly" [validationBehavior]="props().validationBehavior" [variant]="props().variant" [size]="props().size" [radius]="props().radius" [fullWidth]="props().fullWidth" [locale]="props().locale" [labels]="props().labels" [ariaLabel]="props()['aria-label']" [ariaLabelledby]="props()['aria-labelledby']" [ariaDescribedby]="props()['aria-describedby']" (selectionChange)="props().onSelectionChange?.($event)" (openChange)="props().onOpenChange?.($event)" />`,
})(RichSelectHost)

class VirtualTableHost { readonly props = signal<VirtualTableOptions>({ columns: [], rows: [] }) }
Component({
  standalone: true, imports: [UmVirtualTable],
  template: `<um-virtual-table [columns]="props().columns" [rows]="props().rows" [rowCount]="props().rowCount" [rowKey]="props().rowKey" [rowHeight]="props().rowHeight" [maxHeight]="props().maxHeight" [sort]="props().sort" [defaultSort]="props().defaultSort" [manualSort]="props().manualSort" [selectionMode]="props().selectionMode" [selectedKeys]="props().selectedKeys" [defaultSelectedKeys]="props().defaultSelectedKeys" [disabledKeys]="props().disabledKeys" [stickyFirstColumn]="props().stickyFirstColumn" [striped]="props().striped" [compact]="props().compact" [loading]="props().loading" [rowActions]="props().rowActions ?? false" [locale]="props().locale" [label]="props().label" [labels]="props().labels" (sortChange)="props().onSortChange?.($event)" (selectionChange)="props().onSelectionChange?.($event)" (rowAction)="props().onRowAction?.($event.key, $event.row)" (rangeChange)="props().onRangeChange?.($event)" />`,
})(VirtualTableHost)

richSelectContract('Angular', makeHostMount(RichSelectHost))
virtualTableContract('Angular', makeHostMount(VirtualTableHost))
