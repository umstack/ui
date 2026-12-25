import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal } from '@angular/core'
import type { Type } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import type { FeatureHintOptions, ProductTourOptions } from '@umstack/core'
import { productTourContract } from '../../core/test-support/product-tour-contract.js'
import { UmFeatureHint, UmProductTour } from '../dist/product-tour.js'

class TourHost {
  readonly props = signal<ProductTourOptions>({})
}
Component({
  standalone: true,
  imports: [UmProductTour],
  template: `
    <um-product-tour
      [steps]="props().steps ?? []"
      [open]="props().open"
      [version]="props().version"
      [previousLabel]="props().previousLabel"
      [nextLabel]="props().nextLabel"
      [doneLabel]="props().doneLabel"
      [skipLabel]="props().skipLabel"
      [formatProgress]="props().formatProgress"
      (openChange)="props().onOpenChange?.($event)"
      (stepChange)="props().onStepChange?.($event.index, $event.step)"
      (end)="props().onEnd?.($event)"
    />
  `,
})(TourHost)

class HintHost {
  readonly props = signal<FeatureHintOptions>({})
}
Component({
  standalone: true,
  imports: [UmFeatureHint],
  template: `
    <um-feature-hint
      [target]="props().target"
      [title]="props().title"
      [content]="props().content"
      [open]="props().open"
      [version]="props().version"
      (openChange)="props().onOpenChange?.($event)"
      (end)="props().onEnd?.($event)"
    />
  `,
})(HintHost)

const mount = <Props>(host: Type<{ props: { set(value: Props): void } }>) => async (element: HTMLElement, initial: Props) => {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const ref = createComponent(host, { environmentInjector: app.injector, hostElement: element })
  ref.instance.props.set(initial)
  app.attachView(ref.hostView)
  const flush = async () => {
    app.tick()
    await Promise.resolve()
    app.tick()
  }
  return {
    update: async (next: Props) => {
      ref.instance.props.set(next)
      await flush()
    },
    flush,
    destroy: () => {
      ref.destroy()
      app.destroy()
    },
  }
}
productTourContract('Angular', mount<ProductTourOptions>(TourHost), mount<FeatureHintOptions>(HintHost))
