import { ContentChild, createComponent, Input, Output, TemplateRef, type Type } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { keepWebElementsOut } from './angular-renderer'
import { ScreenFrame, ScreenHeading } from './screens/angular-screen'

/**
 * Vite does not run the Angular compiler, and Angular cannot see signal inputs, outputs and queries at run time
 * without it. This adds the metadata that the Angular build writes, so the screens themselves stay plain Angular code.
 */
function describeSignals(type: Type<unknown>, inputs: string[], outputs: string[] = []): void {
  // `isSignal` is what the Angular compiler passes. It is not in the public type.
  for (const name of inputs) Input({ isSignal: true, alias: name } as Input)(type.prototype as object, name)
  for (const name of outputs) Output(name)(type.prototype as object, name)
}

describeSignals(ScreenHeading, ['level', 'text', 'look', 'focusTarget'])
describeSignals(ScreenFrame, ['heading', 'subtitle', 'emptyTitle', 'emptyText', 'message', 'locale', 'headingLevel', 'load'], ['data'])
ContentChild(TemplateRef, { isSignal: true } as object)(ScreenFrame.prototype, 'content')

const described = new WeakSet<Type<unknown>>()

export async function mountAngularScreen(type: Type<unknown>, host: HTMLElement, props: object): Promise<() => void> {
  if (!described.has(type)) {
    described.add(type)
    describeSignals(type, ['locale', 'headingLevel', 'load'])
  }
  const app = await createApplication()
  keepWebElementsOut(app.injector)
  const screen = createComponent(type, { environmentInjector: app.injector, hostElement: host.appendChild(document.createElement('div')) })
  for (const [name, value] of Object.entries(props)) if (value !== undefined) screen.setInput(name, value)
  app.attachView(screen.hostView)
  screen.changeDetectorRef.detectChanges()
  return () => app.destroy()
}
