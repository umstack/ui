/** @jsxImportSource @solidjs/web */
import { createSignal, Match, Switch } from 'solid-js'
import { AddressField } from '@umstack/solid/address-field'
import { CascadingSelect } from '@umstack/solid/cascading-select'
import { ChoiceCards } from '@umstack/solid/choice-cards'
import { ConsentField } from '@umstack/solid/consent-field'
import { PasswordField } from '@umstack/solid/password-field'
import { Rating } from '@umstack/solid/rating'
import { RepeatableRows } from '@umstack/solid/repeatable-rows'
import { SlugField } from '@umstack/solid/slug-field'
import { SurveyGrid } from '@umstack/solid/survey-grid'
import { TagInput } from '@umstack/solid/tag-input'
import { UkrainianNameField } from '@umstack/solid/ukrainian-name-field'
import { UnitField } from '@umstack/solid/unit-field'
import { createAcademicLevels, formBasicsTexts } from './form-basics-examples'
import type { FormBasicsSlug } from './remix-form-basics'

export function SolidFormBasicsDemo(props: { kind: FormBasicsSlug }) {
  const t = formBasicsTexts()
  const levels = createAcademicLevels(t.uk)
  const [status, setStatus] = createSignal(t.notSubmitted)
  const [slugTitle, setSlugTitle] = createSignal(t.slugDefaultTitle)

  return (
    <form
      class="fb-demo-stack"
      onSubmit={event => {
        event.preventDefault()
        const summary = [...new FormData(event.currentTarget).entries()]
          .map(([k, v]) => `${k}=${String(v)}`)
          .join(', ')
        setStatus(`${t.submitted}: ${summary || '—'}`)
      }}
      onReset={() => {
        setSlugTitle(t.slugDefaultTitle)
        setStatus(t.notSubmitted)
      }}
    >
      <Switch>
        <Match when={props.kind === 'tag-input'}>
          <TagInput labels={t.labels.tagInput} name="emails" type="email" label={`Solid: ${t.tagLabel}`} description={t.tagDesc} placeholder={t.tagPlaceholder} defaultValue={['anna@edu.ua']} required />
        </Match>
        <Match when={props.kind === 'repeatable-rows'}>
          <RepeatableRows labels={t.labels.repeatableRows} name="team" label={`Solid: ${t.rowsLabel}`} description={t.rowsDesc} fields={t.rowsFields} minRows={1} maxRows={4} defaultValue={t.rowsDefault} required />
        </Match>
        <Match when={props.kind === 'cascading-select'}>
          <CascadingSelect labels={t.labels.cascadingSelect} label={`Solid: ${t.cascadeLabel}`} description={t.cascadeDesc} levels={levels} required />
        </Match>
        <Match when={props.kind === 'password-field'}>
          <PasswordField labels={t.labels.passwordField} name="password" label={`Solid: ${t.passwordLabel}`} description={t.passwordDesc} purpose="new-password" rules={t.passwordRules} required />
        </Match>
        <Match when={props.kind === 'choice-cards'}>
          <ChoiceCards labels={t.labels.choiceCards} name="format" label={`Solid: ${t.choiceLabel}`} options={t.choiceOptions} defaultValue={['online']} required />
        </Match>
        <Match when={props.kind === 'survey-grid'}>
          <SurveyGrid labels={t.labels.surveyGrid} name="survey" label={`Solid: ${t.surveyLabel}`} questions={t.surveyQuestions} scale={t.surveyScale} required />
        </Match>
        <Match when={props.kind === 'rating'}>
          <Rating labels={t.labels.rating} name="score" label={`Solid: ${t.ratingLabel}`} max={5} allowClear defaultValue={4} required />
        </Match>
        <Match when={props.kind === 'unit-field'}>
          <UnitField labels={t.labels.unitField} name="qty" unitName="unit" label={`Solid: ${t.unitLabel}`} units={t.units} defaultValue="12.5" defaultUnit="kg" required />
        </Match>
        <Match when={props.kind === 'ukrainian-name-field'}>
          <UkrainianNameField labels={t.labels.ukrainianNameField} name="student" label={`Solid: ${t.ukNameLabel}`} description={t.ukNameDesc} required />
        </Match>
        <Match when={props.kind === 'address-field'}>
          <AddressField labels={t.labels.addressField} name="address" label={`Solid: ${t.addressLabel}`} required />
        </Match>
        <Match when={props.kind === 'consent-field'}>
          <ConsentField labels={t.labels.consentField} name="consent" text={t.consentText} version={t.consentVersion} />
        </Match>
        <Match when={props.kind === 'slug-field'}>
          <div class="fb-demo-stack">
            <label class="fb-demo-title">
              <span>{t.slugTitleLabel}</span>
              <input
                type="text"
                value={slugTitle()}
                onInput={e => setSlugTitle(e.currentTarget.value)}
              />
            </label>
            <SlugField labels={t.labels.slugField} name="slug" label={`Solid: ${t.slugLabel}`} prefix="https://courses.edu.ua/" source={slugTitle()} required />
          </div>
        </Match>
      </Switch>
      <div class="fb-demo-actions">
        <button type="submit">{t.submit}</button>
        <button type="reset">{t.reset}</button>
      </div>
      <p class="fb-demo-note" role="status">{status()}</p>
    </form>
  )
}
