import { Component, computed, ElementRef, inject, input, signal } from '@angular/core'
import { UmButton } from '@umstack/angular/button'
import { UmCard, UmCardBody } from '@umstack/angular/card'
import { UmCheckbox } from '@umstack/angular/checkbox'
import { UmChip } from '@umstack/angular/chip'
import { UmProgress } from '@umstack/angular/progress'
import { ScreenFrame, ScreenHeading } from '../angular-screen'
import { focusAfterUpdate, nextLevel, type HeadingLevel, type LoadScreen, type ScreenLocale } from '../screen'
import { describeOnboarding, loadOnboarding, onboardingTexts, restartOnboarding, setStep, startOnboarding, type OnboardingStep, type StepStatus } from './onboarding'

@Component({
  selector: 'onboarding-screen',
  standalone: true,
  imports: [ScreenFrame, ScreenHeading, UmButton, UmCard, UmCardBody, UmCheckbox, UmChip, UmProgress],
  host: { style: 'display: contents' },
  template: `
    <screen-frame
      [heading]="texts().title" [subtitle]="texts().subtitle" [emptyTitle]="texts().emptyTitle" [emptyText]="texts().emptyText"
      [message]="state().message" [locale]="locale()" [headingLevel]="headingLevel()" [load]="load()" (data)="open($event)"
    >
      <ng-template>
        <div class="screen-stack">
          <um-progress [label]="texts().progress" [value]="view().percent" [valueLabel]="view().progress" [showValueLabel]="true" />
          <div role="status">
            @if (view().finished; as finished) {
              <um-card>
                <um-card-body>
                  <div class="screen-stack">
                    <screen-heading [level]="subLevel()" [text]="finished.title" />
                    <p>{{ finished.text }}</p>
                  </div>
                </um-card-body>
              </um-card>
            }
          </div>
          <screen-heading [level]="subLevel()" [text]="texts().steps" [focusTarget]="true" />
          <ol class="screen-list">
            @for (step of state().steps; track step.id) {
              <li [attr.aria-current]="step.id === view().next ? 'step' : null">
                <div class="screen-stack">
                  <div class="screen-row">
                    <um-checkbox [checked]="step.status === 'done'" [lineThrough]="true" (checkedChange)="set(step.id, $event ? 'done' : 'open')">{{ step.title }}</um-checkbox>
                    @if (step.id === view().next) { <um-chip size="sm" variant="flat" color="primary">{{ texts().next }}</um-chip> }
                    @if (step.optional) { <um-chip size="sm" variant="flat">{{ step.status === 'skipped' ? texts().skipped : texts().optional }}</um-chip> }
                  </div>
                  <p class="screen-text">{{ step.text }}</p>
                </div>
                <div class="screen-row">
                  @if (step.status === 'open') { <um-btn size="sm" [href]="step.href">{{ step.action }}</um-btn> }
                  @if (step.optional && step.status !== 'done') {
                    <um-btn
                      size="sm" variant="light" [aria-label]="step.status === 'skipped' ? texts().restoreOf(step.title) : texts().skipOf(step.title)"
                      (click)="set(step.id, step.status === 'skipped' ? 'open' : 'skipped')"
                    >{{ step.status === 'skipped' ? texts().restore : texts().skip }}</um-btn>
                  }
                </div>
              </li>
            }
          </ol>
          <div class="screen-row"><um-btn variant="light" (click)="restart()">{{ texts().again }}</um-btn></div>
        </div>
      </ng-template>
    </screen-frame>
  `,
})
export class OnboardingScreen {
  readonly locale = input<ScreenLocale>('en')
  readonly headingLevel = input<HeadingLevel>(1)
  readonly load = input<LoadScreen<OnboardingStep[]>>(loadOnboarding)

  readonly state = signal(startOnboarding())
  readonly texts = computed(() => onboardingTexts[this.locale()])
  readonly subLevel = computed(() => nextLevel(this.headingLevel()))
  readonly view = computed(() => describeOnboarding(this.state(), this.locale()))
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)

  open(steps: OnboardingStep[]) {
    this.state.set(startOnboarding(steps))
  }

  set(id: string, status: StepStatus) {
    this.state.update(state => setStep(state, id, status))
  }

  restart() {
    this.state.update(state => restartOnboarding(state, this.locale()))
    focusAfterUpdate(() => this.host.nativeElement, '[data-focus]')
  }
}
