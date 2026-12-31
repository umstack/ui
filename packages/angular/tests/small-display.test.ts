import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import type { CountdownParts, ReactionItem, ReactionOption } from '@umstack/core'
import { smallDisplayContract } from '../../core/test-support/small-display-contract.js'
import { UmCountUp } from '../dist/count-up.js'
import { UmCountdown } from '../dist/countdown.js'
import { UmMeter } from '../dist/meter.js'
import { UmReactionBar } from '../dist/reaction-bar.js'
import { UmRelativeTime } from '../dist/relative-time.js'
import { UmErrorPage, UmResultPage } from '../dist/result-page.js'
import { UmSettingsList } from '../dist/settings-list.js'
import { UmStatusDot } from '../dist/status-dot.js'
import { UmWatermark } from '../dist/watermark.js'

class SmallDisplayHost {
  readonly kind = signal<string>('')
  readonly props = signal<Record<string, any>>({})
  onTick(parts: CountdownParts) { this.props().onTick?.(parts) }
  onComplete() { this.props().onComplete?.() }
  onCountUpComplete(value: number) { this.props().onComplete?.(value) }
  onToggle(e: { item: ReactionItem; reactions: ReactionItem[] }) { this.props().onToggle?.(e.item, e.reactions) }
  onAdd(e: { option: ReactionOption; reactions: ReactionItem[] }) { this.props().onAdd?.(e.option, e.reactions) }
  onReactionsChange(r: ReactionItem[]) { this.props().onReactionsChange?.(r) }
  onItemChange(e: { id: string; checked: boolean; values: Record<string, boolean> }) {
    this.props().onItemChange?.(e.id, e.checked, e.values)
  }
  onValuesChange(v: Record<string, boolean>) { this.props().onValuesChange?.(v) }
}

Component({
  standalone: true,
  imports: [
    UmRelativeTime,
    UmCountdown,
    UmCountUp,
    UmMeter,
    UmStatusDot,
    UmReactionBar,
    UmResultPage,
    UmErrorPage,
    UmSettingsList,
    UmWatermark,
  ],
  template: `
    @switch (kind()) {
      @case ('relativeTime') {
        <um-relative-time
          [value]="props().value"
          [now]="props().now"
          [locale]="props().locale"
          [numeric]="props().numeric"
          [timeZone]="props().timeZone"
          [disableTooltip]="props().disableTooltip"
          [invalidLabel]="props().invalidLabel"
        />
      }
      @case ('countdown') {
        <um-countdown
          [target]="props().target"
          [now]="props().now"
          [locale]="props().locale"
          [variant]="props().variant"
          [urgentThresholdMs]="props().urgentThresholdMs"
          [paused]="props().paused"
          [labels]="props().labels"
          (tick)="onTick($event)"
          (complete)="onComplete()"
        />
      }
      @case ('countUp') {
        <um-count-up
          [value]="props().value"
          [from]="props().from"
          [duration]="props().duration"
          [easing]="props().easing"
          [locale]="props().locale"
          [prefix]="props().prefix"
          [suffix]="props().suffix"
          [disableAnimation]="props().disableAnimation"
          (complete)="onCountUpComplete($event)"
        />
      }
      @case ('meter') {
        <um-meter
          [value]="props().value"
          [min]="props().min"
          [max]="props().max"
          [low]="props().low"
          [high]="props().high"
          [optimum]="props().optimum"
          [label]="props().label"
          [valueLabel]="props().valueLabel"
          [color]="props().color"
        />
      }
      @case ('statusDot') {
        <um-status-dot
          [status]="props().status"
          [label]="props().label"
          [size]="props().size"
          [pulse]="props().pulse"
          [live]="props().live"
        />
      }
      @case ('reactionBar') {
        <um-reaction-bar
          [reactions]="props().reactions"
          [defaultReactions]="props().defaultReactions"
          [availableReactions]="props().availableReactions"
          [allowAdd]="props().allowAdd"
          [disabled]="props().disabled"
          [labels]="props().labels"
          (toggle)="onToggle($event)"
          (add)="onAdd($event)"
          (reactionsChange)="onReactionsChange($event)"
        />
      }
      @case ('resultPage') {
        <um-result-page
          [status]="props().status"
          [title]="props().title"
          [description]="props().description"
          [code]="props().code"
          [details]="props().details"
          [headingLevel]="props().headingLevel"
          [focusTitle]="props().focusTitle"
          [live]="props().live"
        >
          @if (props().actionText) {
            <button actions type="button">{{ props().actionText }}</button>
          }
        </um-result-page>
      }
      @case ('errorPage') {
        <um-error-page
          [code]="props().code"
          [title]="props().title"
          [description]="props().description"
          [referenceId]="props().referenceId"
          [details]="props().details"
          [labels]="props().labels"
          (reconnect)="props().onReconnect?.()"
        >
          @if (props().actionText) {
            <button actions type="button">{{ props().actionText }}</button>
          }
        </um-error-page>
      }
      @case ('settingsList') {
        @if (props().wrapInForm) {
          <form>
            <um-settings-list
              [items]="props().items"
              [values]="props().values"
              [defaultValues]="props().defaultValues"
              [title]="props().title"
              [headingLevel]="props().headingLevel"
              [description]="props().description"
              [disabled]="props().disabled"
              [readOnly]="props().readOnly"
              (itemChange)="onItemChange($event)"
              (valuesChange)="onValuesChange($event)"
            />
          </form>
        } @else {
          <um-settings-list
            [items]="props().items"
            [values]="props().values"
            [defaultValues]="props().defaultValues"
            [title]="props().title"
            [headingLevel]="props().headingLevel"
            [description]="props().description"
            [disabled]="props().disabled"
            [readOnly]="props().readOnly"
            (itemChange)="onItemChange($event)"
            (valuesChange)="onValuesChange($event)"
          />
        }
      }
      @case ('watermark') {
        <um-watermark
          [text]="props().text"
          [opacity]="props().opacity"
          [fullPage]="props().fullPage"
          [protect]="props().protect"
        >
          @if (props().contentText) {
            <p>{{ props().contentText }}</p>
          }
        </um-watermark>
      }
    }
  `,
})(SmallDisplayHost)

function makeAngularMount(kind: string) {
  return async (initial: Record<string, any>) => {
    const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
    const container = document.createElement('div')
    document.body.append(container)
    const ref = createComponent(SmallDisplayHost, { environmentInjector: app.injector, hostElement: container })
    ref.instance.kind.set(kind)
    ref.instance.props.set(initial)
    app.attachView(ref.hostView)
    const flush = async () => {
      app.tick()
      await Promise.resolve()
      app.tick()
    }
    await flush()
    return {
      container,
      flush,
      update: async (next: Record<string, any>) => {
        ref.instance.props.update(current => ({ ...current, ...next }))
        await flush()
      },
      destroy: () => {
        ref.destroy()
        app.destroy()
        container.remove()
      },
    }
  }
}

smallDisplayContract('Angular', {
  relativeTime: makeAngularMount('relativeTime'),
  countdown: makeAngularMount('countdown'),
  countUp: makeAngularMount('countUp'),
  meter: makeAngularMount('meter'),
  statusDot: makeAngularMount('statusDot'),
  reactionBar: makeAngularMount('reactionBar'),
  resultPage: makeAngularMount('resultPage'),
  errorPage: makeAngularMount('errorPage'),
  settingsList: makeAngularMount('settingsList'),
  watermark: makeAngularMount('watermark'),
})
