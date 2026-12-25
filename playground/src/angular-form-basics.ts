import { Component, signal, type Type } from '@angular/core'
import { UmAddressField } from '@umstack/angular/address-field'
import { UmCascadingSelect } from '@umstack/angular/cascading-select'
import { UmChoiceCards } from '@umstack/angular/choice-cards'
import { UmConsentField } from '@umstack/angular/consent-field'
import { UmPasswordField } from '@umstack/angular/password-field'
import { UmRating } from '@umstack/angular/rating'
import { UmRepeatableRows } from '@umstack/angular/repeatable-rows'
import { UmSlugField } from '@umstack/angular/slug-field'
import { UmSurveyGrid } from '@umstack/angular/survey-grid'
import { UmTagInput } from '@umstack/angular/tag-input'
import { UmUkrainianNameField } from '@umstack/angular/ukrainian-name-field'
import { UmUnitField } from '@umstack/angular/unit-field'
import { createAcademicLevels, formBasicsTexts } from './form-basics-examples'
import type { FormBasicsSlug } from './remix-form-basics'

function makeHost(kind: FormBasicsSlug, fieldTemplate: string, imports: Type<unknown>[]): Type<unknown> {
  class FormBasicsHost {
    readonly t = formBasicsTexts()
    readonly levels = createAcademicLevels(this.t.uk)
    readonly defaultEmails = ['anna@edu.ua']
    readonly defaultChoice = ['online']
    readonly status = signal(this.t.notSubmitted)
    readonly slugTitle = signal(this.t.slugDefaultTitle)

    onSubmit(event: Event) {
      event.preventDefault()
      const summary = [...new FormData(event.currentTarget as HTMLFormElement).entries()]
        .map(([k, v]) => `${k}=${String(v)}`)
        .join(', ')
      this.status.set(`${this.t.submitted}: ${summary || '—'}`)
    }

    onReset() {
      this.slugTitle.set(this.t.slugDefaultTitle)
      this.status.set(this.t.notSubmitted)
    }

    onTitleInput(event: Event) {
      this.slugTitle.set((event.target as HTMLInputElement).value)
    }
  }
  Component({
    selector: `pg-fb-${kind}`,
    standalone: true,
    imports,
    template: `
      <form class="fb-demo-stack" (submit)="onSubmit($event)" (reset)="onReset()">
        ${fieldTemplate}
        <div class="fb-demo-actions">
          <button type="submit">{{ t.submit }}</button>
          <button type="reset">{{ t.reset }}</button>
        </div>
        <p class="fb-demo-note" role="status">{{ status() }}</p>
      </form>
    `,
  })(FormBasicsHost)
  return FormBasicsHost
}

export const angularFormBasicsHosts: Record<FormBasicsSlug, Type<unknown>> = {
  'tag-input': makeHost(
    'tag-input',
    '<um-tag-input [labels]="t.labels.tagInput" name="emails" type="email" [label]="\'Angular: \' + t.tagLabel" [description]="t.tagDesc" [placeholder]="t.tagPlaceholder" [defaultValue]="defaultEmails" [required]="true" />',
    [UmTagInput],
  ),
  'repeatable-rows': makeHost(
    'repeatable-rows',
    '<um-repeatable-rows [labels]="t.labels.repeatableRows" name="team" [label]="\'Angular: \' + t.rowsLabel" [description]="t.rowsDesc" [fields]="t.rowsFields" [minRows]="1" [maxRows]="4" [defaultValue]="t.rowsDefault" [required]="true" />',
    [UmRepeatableRows],
  ),
  'cascading-select': makeHost(
    'cascading-select',
    '<um-cascading-select [labels]="t.labels.cascadingSelect" [label]="\'Angular: \' + t.cascadeLabel" [description]="t.cascadeDesc" [levels]="levels" [required]="true" />',
    [UmCascadingSelect],
  ),
  'password-field': makeHost(
    'password-field',
    '<um-password-field [labels]="t.labels.passwordField" name="password" purpose="new-password" [label]="\'Angular: \' + t.passwordLabel" [description]="t.passwordDesc" [rules]="t.passwordRules" [required]="true" />',
    [UmPasswordField],
  ),
  'choice-cards': makeHost(
    'choice-cards',
    '<um-choice-cards [labels]="t.labels.choiceCards" name="format" [label]="\'Angular: \' + t.choiceLabel" [options]="t.choiceOptions" [defaultValue]="defaultChoice" [required]="true" />',
    [UmChoiceCards],
  ),
  'survey-grid': makeHost(
    'survey-grid',
    '<um-survey-grid [labels]="t.labels.surveyGrid" name="survey" [label]="\'Angular: \' + t.surveyLabel" [questions]="t.surveyQuestions" [scale]="t.surveyScale" [required]="true" />',
    [UmSurveyGrid],
  ),
  rating: makeHost(
    'rating',
    '<um-rating [labels]="t.labels.rating" name="score" [label]="\'Angular: \' + t.ratingLabel" [max]="5" [allowClear]="true" [defaultValue]="4" [required]="true" />',
    [UmRating],
  ),
  'unit-field': makeHost(
    'unit-field',
    '<um-unit-field [labels]="t.labels.unitField" name="qty" unitName="unit" [label]="\'Angular: \' + t.unitLabel" [units]="t.units" defaultValue="12.5" defaultUnit="kg" [required]="true" />',
    [UmUnitField],
  ),
  'ukrainian-name-field': makeHost(
    'ukrainian-name-field',
    '<um-ukrainian-name-field [labels]="t.labels.ukrainianNameField" name="student" [label]="\'Angular: \' + t.ukNameLabel" [description]="t.ukNameDesc" [required]="true" />',
    [UmUkrainianNameField],
  ),
  'address-field': makeHost(
    'address-field',
    '<um-address-field [labels]="t.labels.addressField" name="address" [label]="\'Angular: \' + t.addressLabel" [required]="true" />',
    [UmAddressField],
  ),
  'consent-field': makeHost(
    'consent-field',
    '<um-consent-field [labels]="t.labels.consentField" name="consent" [text]="t.consentText" [version]="t.consentVersion" />',
    [UmConsentField],
  ),
  'slug-field': makeHost(
    'slug-field',
    `<div class="fb-demo-stack">
      <label class="fb-demo-title">
        <span>{{ t.slugTitleLabel }}</span>
        <input type="text" [value]="slugTitle()" (input)="onTitleInput($event)" />
      </label>
      <um-slug-field [labels]="t.labels.slugField" name="slug" [label]="'Angular: ' + t.slugLabel" prefix="https://courses.edu.ua/" [source]="slugTitle()" [required]="true" />
    </div>`,
    [UmSlugField],
  ),
}
