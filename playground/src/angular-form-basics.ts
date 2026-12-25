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
    readonly defaultRows = [{ name: 'Олена Коваль', role: 'lead' }]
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
      <form style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:34rem" (submit)="onSubmit($event)" (reset)="onReset()">
        ${fieldTemplate}
        <div style="display:flex;gap:0.5rem">
          <button type="submit">{{ t.submit }}</button>
          <button type="reset">{{ t.reset }}</button>
        </div>
        <p role="status" style="margin:0">{{ status() }}</p>
      </form>
    `,
  })(FormBasicsHost)
  return FormBasicsHost
}

export const angularFormBasicsHosts: Record<FormBasicsSlug, Type<unknown>> = {
  'tag-input': makeHost(
    'tag-input',
    '<um-tag-input name="emails" type="email" [label]="\'Angular: \' + t.tagLabel" [description]="t.tagDesc" [placeholder]="t.tagPlaceholder" [defaultValue]="defaultEmails" [required]="true" />',
    [UmTagInput],
  ),
  'repeatable-rows': makeHost(
    'repeatable-rows',
    '<um-repeatable-rows name="team" [label]="\'Angular: \' + t.rowsLabel" [description]="t.rowsDesc" [fields]="t.rowsFields" [minRows]="1" [maxRows]="4" [defaultValue]="defaultRows" [required]="true" />',
    [UmRepeatableRows],
  ),
  'cascading-select': makeHost(
    'cascading-select',
    '<um-cascading-select [label]="\'Angular: \' + t.cascadeLabel" [description]="t.cascadeDesc" [levels]="levels" [required]="true" />',
    [UmCascadingSelect],
  ),
  'password-field': makeHost(
    'password-field',
    '<um-password-field name="password" purpose="new-password" [label]="\'Angular: \' + t.passwordLabel" [description]="t.passwordDesc" [rules]="t.passwordRules" [required]="true" />',
    [UmPasswordField],
  ),
  'choice-cards': makeHost(
    'choice-cards',
    '<um-choice-cards name="format" [label]="\'Angular: \' + t.choiceLabel" [options]="t.choiceOptions" [defaultValue]="defaultChoice" [required]="true" />',
    [UmChoiceCards],
  ),
  'survey-grid': makeHost(
    'survey-grid',
    '<um-survey-grid name="survey" [label]="\'Angular: \' + t.surveyLabel" [questions]="t.surveyQuestions" [scale]="t.surveyScale" [required]="true" />',
    [UmSurveyGrid],
  ),
  rating: makeHost(
    'rating',
    '<um-rating name="score" [label]="\'Angular: \' + t.ratingLabel" [max]="5" [allowClear]="true" [defaultValue]="4" [required]="true" />',
    [UmRating],
  ),
  'unit-field': makeHost(
    'unit-field',
    '<um-unit-field name="qty" unitName="unit" [label]="\'Angular: \' + t.unitLabel" [units]="t.units" defaultValue="12.5" defaultUnit="kg" [required]="true" />',
    [UmUnitField],
  ),
  'ukrainian-name-field': makeHost(
    'ukrainian-name-field',
    '<um-ukrainian-name-field name="student" [label]="\'Angular: \' + t.ukNameLabel" [description]="t.ukNameDesc" [labels]="t.ukNameLabels" [required]="true" />',
    [UmUkrainianNameField],
  ),
  'address-field': makeHost(
    'address-field',
    '<um-address-field name="address" [label]="\'Angular: \' + t.addressLabel" [labels]="t.addressLabels" [required]="true" />',
    [UmAddressField],
  ),
  'consent-field': makeHost(
    'consent-field',
    '<um-consent-field name="consent" [text]="t.consentText" [version]="t.consentVersion" />',
    [UmConsentField],
  ),
  'slug-field': makeHost(
    'slug-field',
    `<div style="display:grid;gap:0.5rem">
      <label style="display:grid;gap:0.25rem;font-size:0.875rem">
        <span>{{ t.slugTitleLabel }}</span>
        <input type="text" [value]="slugTitle()" (input)="onTitleInput($event)" style="padding:0.5rem;border-radius:0.5rem;border:1px solid var(--um-default-300)" />
      </label>
      <um-slug-field name="slug" [label]="'Angular: ' + t.slugLabel" prefix="https://courses.edu.ua/" [source]="slugTitle()" [required]="true" />
    </div>`,
    [UmSlugField],
  ),
}
