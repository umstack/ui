import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { commandPaletteContract } from '../../core/test-support/command-palette-contract.js'
import type { CommandPaletteContractProps } from '../../core/test-support/command-palette-contract.js'
import { UmCommandPalette } from '../dist/command-palette.js'

class PaletteHost {
  readonly props = signal<CommandPaletteContractProps>({})
}
Component({
  standalone: true,
  imports: [UmCommandPalette],
  template: `
    <um-command-palette
      [items]="props().items ?? []"
      [open]="props().open"
      [defaultOpen]="props().defaultOpen ?? false"
      [hotkey]="props().hotkey"
      [filter]="props().filter"
      [loading]="props().loading"
      [closeOnSelect]="props().closeOnSelect"
      [label]="props().label"
      [closeLabel]="props().closeLabel"
      [backLabel]="props().backLabel"
      [showRecent]="props().showRecent"
      [maxRecent]="props().maxRecent"
      [recentValues]="props().recentValues"
      [defaultRecentValues]="props().defaultRecentValues"
      [allowFavorites]="props().allowFavorites"
      [favoriteValues]="props().favoriteValues"
      [defaultFavoriteValues]="props().defaultFavoriteValues"
      [favoriteAddLabel]="props().favoriteAddLabel"
      [favoriteRemoveLabel]="props().favoriteRemoveLabel"
      [formatFavorite]="props().formatFavorite"
      [storageKey]="props().storageKey"
      [emptyContent]="props().emptyContent"
      [loadingContent]="props().loadingContent"
      [formatResults]="props().formatResults"
      (openChange)="props().onOpenChange?.($event)"
      (queryChange)="props().onQueryChange?.($event)"
      (pageChange)="props().onPageChange?.($event)"
      (recentChange)="props().onRecentChange?.($event)"
      (favoriteChange)="props().onFavoriteChange?.($event)"
      (action)="props().onAction?.($event.value, $event.item)"
    />
  `,
})(PaletteHost)

commandPaletteContract('Angular', async (host, initial) => {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const ref = createComponent(PaletteHost, { environmentInjector: app.injector, hostElement: host })
  ref.instance.props.set(initial)
  app.attachView(ref.hostView)
  const flush = async () => {
    app.tick()
    await Promise.resolve()
    app.tick()
  }
  return {
    update: async next => {
      ref.instance.props.set(next)
      await flush()
    },
    flush,
    destroy: () => {
      ref.destroy()
      app.destroy()
    },
  }
})
