import { isPlatformServer } from '@angular/common'
import { afterRenderEffect, DestroyRef, inject, PLATFORM_ID, untracked } from '@angular/core'
import type { ElementRef, Signal } from '@angular/core'
import { renderView } from '@umstack/core'
import type { View } from '@umstack/core'

interface Controller {
  connect: () => void
  disconnect: () => void
  sync: () => void
}

/**
 * Connects a core controller that owns the content of an element. Effects after a render do not run on a server,
 * so the component calls the returned function from `ngAfterViewChecked` to write the content there.
 */
export function connectView<Options>(
  root: Signal<ElementRef<HTMLElement>>,
  options: Signal<Options>,
  createView: (options: Options) => View,
  Controller: new (root: HTMLElement, readOptions: () => Options) => Controller,
): () => void {
  if (isPlatformServer(inject(PLATFORM_ID))) {
    return () => renderView(root().nativeElement, createView(options()))
  }
  let controller: Controller | undefined
  afterRenderEffect(() => {
    options()
    const element = root().nativeElement
    untracked(() => {
      if (controller) return controller.sync()
      controller = new Controller(element, () => untracked(options))
      controller.connect()
    })
  })
  inject(DestroyRef).onDestroy(() => controller?.disconnect())
  return () => {}
}
