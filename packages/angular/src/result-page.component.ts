import '@umstack/core/css/result-page'
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core'
import {
  cls,
  connectResultPage,
  resolveErrorPage,
  resolveResultPage,
  type ErrorPageCode,
  type ErrorPageLabels,
  type ErrorPageOptions,
  type ErrorPagePreset,
  type ResultHeadingLevel,
  type ResultPageOptions,
  type ResultPageView,
  type ResultStatus,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

export type {
  ErrorPageCode,
  ErrorPageLabels,
  ErrorPageOptions,
  ErrorPagePreset,
  ResultHeadingLevel,
  ResultPageOptions,
  ResultPageView,
  ResultStatus,
}

let nextResultId = 0

const RESULT_TEMPLATE = `
  <section
    #rootEl
    [class]="cls('result-page', class())"
    [attr.data-status]="view().status"
    [attr.data-tone]="view().tone"
    [attr.data-size]="view().size"
    [attr.data-variant]="view().variant"
    [attr.role]="view().role ?? null"
    [attr.aria-labelledby]="id + '-title'"
    [attr.aria-describedby]="view().description ? id + '-description' : null"
  >
    <div class="result-page-icon" aria-hidden="true">
      <ng-content select="[icon]">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          @for (d of view().iconPaths; track d) {
            <path [attr.d]="d" />
          }
        </svg>
      </ng-content>
    </div>
    @if (view().code) {
      <span class="result-page-code">{{ view().code }}</span>
    }
    <div class="result-page-body">
      @switch (view().headingLevel) {
        @case (1) { <h1 [id]="id + '-title'" [attr.tabindex]="focusTitle() ? -1 : null" class="result-page-title">{{ view().title }}</h1> }
        @case (2) { <h2 [id]="id + '-title'" [attr.tabindex]="focusTitle() ? -1 : null" class="result-page-title">{{ view().title }}</h2> }
        @case (3) { <h3 [id]="id + '-title'" [attr.tabindex]="focusTitle() ? -1 : null" class="result-page-title">{{ view().title }}</h3> }
        @case (4) { <h4 [id]="id + '-title'" [attr.tabindex]="focusTitle() ? -1 : null" class="result-page-title">{{ view().title }}</h4> }
        @case (5) { <h5 [id]="id + '-title'" [attr.tabindex]="focusTitle() ? -1 : null" class="result-page-title">{{ view().title }}</h5> }
        @default { <h6 [id]="id + '-title'" [attr.tabindex]="focusTitle() ? -1 : null" class="result-page-title">{{ view().title }}</h6> }
      }
      @if (view().description) {
        <p [id]="id + '-description'" class="result-page-description">{{ view().description }}</p>
      }
      @if (view().details) {
        <p class="result-page-details">{{ view().details }}</p>
      }
    </div>
    <div class="result-page-actions">
      <ng-content select="[actions]" />
      <ng-content />
    </div>
  </section>
`

@Component({
  selector: 'um-result-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: RESULT_TEMPLATE,
})
export class UmResultPage {
  readonly status = input<ResultStatus | undefined>(undefined)
  readonly title = input<string | undefined>(undefined)
  readonly description = input<string | undefined>(undefined)
  readonly code = input<string | undefined>(undefined)
  readonly details = input<string | undefined>(undefined)
  readonly headingLevel = input<ResultHeadingLevel | undefined>(undefined)
  readonly size = input<'default' | 'compact' | undefined>(undefined)
  readonly variant = input<'plain' | 'card' | undefined>(undefined)
  readonly live = input<boolean | undefined>(false)
  readonly focusTitle = input<boolean | undefined>(false)
  readonly class = input<string | undefined>(undefined)

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  protected readonly id = `um-result-page-${++nextResultId}`
  protected readonly view = computed(() => resolveResultPage({
    status: this.status(),
    title: this.title(),
    description: this.description(),
    code: this.code(),
    details: this.details(),
    headingLevel: this.headingLevel(),
    size: this.size(),
    variant: this.variant(),
    live: this.live(),
    i18n: this.i18n(),
  }))

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => destroyRef.onDestroy(connectResultPage(this.rootEl().nativeElement, () => ({ focusTitle: this.focusTitle() }))))
  }
}

@Component({
  selector: 'um-error-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: RESULT_TEMPLATE,
})
export class UmErrorPage {
  readonly code = input<ErrorPageCode | undefined>('404')
  readonly title = input<string | undefined>(undefined)
  readonly description = input<string | undefined>(undefined)
  readonly details = input<string | undefined>(undefined)
  readonly referenceId = input<string | undefined>(undefined)
  readonly headingLevel = input<ResultHeadingLevel | undefined>(undefined)
  readonly size = input<'default' | 'compact' | undefined>(undefined)
  readonly variant = input<'plain' | 'card' | undefined>(undefined)
  readonly focusTitle = input<boolean | undefined>(false)
  readonly labels = input<ErrorPageLabels | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  /** The browser reports that the connection is back. Only for `code="offline"`. */
  readonly reconnect = output<void>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  protected readonly id = `um-error-page-${++nextResultId}`
  protected readonly view = computed(() => resolveErrorPage({
    code: this.code(),
    title: this.title(),
    description: this.description(),
    details: this.details(),
    referenceId: this.referenceId(),
    headingLevel: this.headingLevel(),
    size: this.size(),
    variant: this.variant(),
    labels: this.labels(),
    i18n: this.i18n(),
  }))

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => destroyRef.onDestroy(connectResultPage(this.rootEl().nativeElement, () => ({
      code: this.code(),
      focusTitle: this.focusTitle(),
      onReconnect: () => this.reconnect.emit(),
    }))))
  }
}
