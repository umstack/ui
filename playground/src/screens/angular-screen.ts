import { NgTemplateOutlet } from '@angular/common'
import { afterNextRender, Component, computed, contentChild, DestroyRef, ElementRef, inject, input, output, signal, TemplateRef } from '@angular/core'
import { UmAlert } from '@umstack/angular/alert'
import { UmButton } from '@umstack/angular/button'
import { UmEmptyState } from '@umstack/angular/empty-state'
import { UmSkeleton } from '@umstack/angular/skeleton'
import { loadScreen, nextLevel, screenTexts, type HeadingLevel, type LoadScreen, type ScreenLocale, type ScreenState } from './screen'
import './screen.css'

@Component({
  selector: 'screen-heading',
  standalone: true,
  host: { style: 'display: contents' },
  template: `
    @switch (level()) {
      @case (1) { <h1 [class]="look()" [attr.tabindex]="tabIndex()" [attr.data-focus]="mark()">{{ text() }}</h1> }
      @case (2) { <h2 [class]="look()" [attr.tabindex]="tabIndex()" [attr.data-focus]="mark()">{{ text() }}</h2> }
      @case (3) { <h3 [class]="look()" [attr.tabindex]="tabIndex()" [attr.data-focus]="mark()">{{ text() }}</h3> }
      @case (4) { <h4 [class]="look()" [attr.tabindex]="tabIndex()" [attr.data-focus]="mark()">{{ text() }}</h4> }
      @case (5) { <h5 [class]="look()" [attr.tabindex]="tabIndex()" [attr.data-focus]="mark()">{{ text() }}</h5> }
      @default { <h6 [class]="look()" [attr.tabindex]="tabIndex()" [attr.data-focus]="mark()">{{ text() }}</h6> }
    }
  `,
})
export class ScreenHeading {
  readonly level = input<HeadingLevel>(1)
  readonly text = input('')
  readonly look = input('screen-heading')
  /** Lets the screen move focus here after a step or a selection changes. */
  readonly focusTarget = input(false)
  readonly tabIndex = computed(() => (this.focusTarget() ? -1 : null))
  readonly mark = computed(() => (this.focusTarget() ? '' : null))
}

/** Title, message line, and the loading, error and empty states of a screen. Put the content in an `<ng-template>`. */
@Component({
  selector: 'screen-frame',
  standalone: true,
  imports: [NgTemplateOutlet, ScreenHeading, UmAlert, UmButton, UmEmptyState, UmSkeleton],
  host: { style: 'display: contents' },
  template: `
    <section class="screen" [attr.aria-label]="heading()" tabindex="-1">
      <header>
        <screen-heading [level]="headingLevel()" [text]="heading()" look="screen-title" />
        <p class="screen-text">{{ subtitle() }}</p>
      </header>
      <p class="screen-message" role="status">{{ status() === 'ready' ? message() : status() === 'loading' ? texts().loading : '' }}</p>
      @switch (status()) {
        @case ('loading') {
          <div class="screen-stack" aria-hidden="true">
            <um-skeleton><div class="screen-block"></div></um-skeleton>
            <um-skeleton><div class="screen-block"></div></um-skeleton>
          </div>
        }
        @case ('error') {
          <um-alert color="danger" [title]="texts().errorTitle">{{ texts().errorText }}</um-alert>
          <div class="screen-row"><um-btn color="primary" (click)="retry()">{{ texts().retry }}</um-btn></div>
        }
        @case ('empty') {
          <um-empty-state [title]="emptyTitle()" [description]="emptyText()" [headingLevel]="next()">
            <um-btn color="primary" (click)="retry()">{{ texts().reload }}</um-btn>
          </um-empty-state>
        }
        @case ('ready') { <ng-container [ngTemplateOutlet]="content()" /> }
      }
    </section>
  `,
})
export class ScreenFrame<T> {
  readonly heading = input('')
  readonly subtitle = input('')
  readonly emptyTitle = input('')
  readonly emptyText = input('')
  /** News for the reader, such as "Saved". It is also announced. */
  readonly message = input('')
  readonly locale = input<ScreenLocale>('en')
  readonly headingLevel = input<HeadingLevel>(1)
  readonly load = input.required<LoadScreen<T>>()
  readonly data = output<T>()
  readonly content = contentChild.required(TemplateRef)

  readonly texts = computed(() => screenTexts[this.locale()])
  readonly next = computed(() => nextLevel(this.headingLevel()))
  readonly status = signal<ScreenState<T>['status']>('loading')
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)
  private stop: (() => void) | undefined

  constructor() {
    afterNextRender(() => this.start())
    inject(DestroyRef).onDestroy(() => this.stop?.())
  }

  retry() {
    // The button goes away, so the screen keeps the focus.
    this.host.nativeElement.querySelector('section')?.focus()
    this.start()
  }

  private start() {
    this.stop?.()
    this.stop = loadScreen(this.load(), this.locale(), state => {
      if (state.status === 'ready') this.data.emit(state.data)
      this.status.set(state.status)
    })
  }
}
