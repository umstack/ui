import { Component, computed, ElementRef, inject, input, signal } from '@angular/core'
import { UmAlert } from '@umstack/angular/alert'
import { UmButton } from '@umstack/angular/button'
import { UmInput } from '@umstack/angular/input'
import { ScreenFrame, ScreenHeading } from '../angular-screen'
import { focusAfterUpdate, nextLevel, type HeadingLevel, type LoadScreen, type ScreenLocale } from '../screen'
import { authFocus, authForm, authTexts, changeAuth, goToAuth, loadAuth, sampleAuth, startAuth, submitAuth, type AuthData, type AuthField, type AuthState, type AuthStep } from './auth'

@Component({
  selector: 'auth-screen',
  standalone: true,
  imports: [ScreenFrame, ScreenHeading, UmAlert, UmButton, UmInput],
  host: { style: 'display: contents' },
  template: `
    <screen-frame
      [heading]="texts().title" [subtitle]="texts().subtitle" [emptyTitle]="texts().emptyTitle" [emptyText]="texts().emptyText"
      [message]="auth().message" [locale]="locale()" [headingLevel]="headingLevel()" [load]="load()" (data)="data.set($event)"
    >
      <ng-template>
        <div class="screen-stack screen-narrow">
          <screen-heading [level]="subLevel()" [text]="step().title" [focusTarget]="true" />
          <p class="screen-text">{{ step().text }}</p>
          <form class="screen-stack" novalidate (submit)="submit($event)">
            @for (field of form().fields; track auth().step + field.name) {
              <um-inp
                [label]="field.label" [name]="field.name" [type]="field.type" [autocomplete]="field.autocomplete"
                [description]="field.hint" [errorMessage]="auth().errors[field.name]" [noClear]="true"
                [value]="auth().values[field.name]" (valueChange)="change(field.name, $event)"
              />
            }
            @if (auth().formError) { <um-alert color="danger">{{ auth().formError }}</um-alert> }
            <um-btn type="submit" color="primary" [fullWidth]="true">{{ step().submit }}</um-btn>
          </form>
          @for (link of form().links; track link.step) {
            <um-btn variant="light" (click)="go(link.step)">{{ link.label }}</um-btn>
          }
          <p class="screen-text">{{ texts().sample(data()) }}</p>
        </div>
      </ng-template>
    </screen-frame>
  `,
})
export class AuthScreen {
  readonly locale = input<ScreenLocale>('en')
  readonly headingLevel = input<HeadingLevel>(1)
  readonly load = input<LoadScreen<AuthData>>(loadAuth)

  readonly data = signal(sampleAuth)
  readonly auth = signal(startAuth())
  readonly texts = computed(() => authTexts[this.locale()])
  readonly subLevel = computed(() => nextLevel(this.headingLevel()))
  readonly step = computed(() => this.texts().steps[this.auth().step])
  readonly form = computed(() => authForm(this.auth().step, this.locale()))
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)

  change(field: AuthField, value: string) {
    this.auth.update(auth => changeAuth(auth, field, value))
  }

  go(step: AuthStep) {
    this.show(goToAuth(this.auth(), step))
  }

  submit(event: Event) {
    event.preventDefault()
    this.show(submitAuth(this.auth(), this.data(), this.locale()))
  }

  private show(next: AuthState) {
    focusAfterUpdate(() => this.host.nativeElement, authFocus(this.auth(), next))
    this.auth.set(next)
  }
}
