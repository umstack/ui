import { isPlatformServer } from '@angular/common'
import { afterRenderEffect, DestroyRef, inject, PLATFORM_ID, untracked } from '@angular/core'
import type { ElementRef, Signal } from '@angular/core'
import { firstView, renderView } from '@umstack/core'
import type { View } from '@umstack/core'

interface Controller {
  view: () => View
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
  Controller: new (root: HTMLElement | undefined, readOptions: () => Options) => Controller,
  createView: (options: Options) => View = first => firstView(Controller, first),
  writeOnServer: (element: HTMLElement, view: View) => void = renderView,
): () => void {
  if (isPlatformServer(inject(PLATFORM_ID))) {
    return () => writeOnServer(root().nativeElement, createView(options()))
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

/** The same for a controller that only adds behavior to content that Angular renders. */
export function connectSlots<Options>(
  root: Signal<ElementRef<HTMLElement>>,
  options: Signal<Options>,
  Controller: new (root: HTMLElement | undefined, readOptions: () => Options) => Controller,
): () => void {
  return connectView(root, options, Controller, undefined, (element, { attributes }) => {
    for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value))
  })
}
