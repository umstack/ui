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
      style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:34rem"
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
          <TagInput name="emails" type="email" label={`Solid: ${t.tagLabel}`} description={t.tagDesc} placeholder={t.tagPlaceholder} defaultValue={['anna@edu.ua']} required />
        </Match>
        <Match when={props.kind === 'repeatable-rows'}>
          <RepeatableRows name="team" label={`Solid: ${t.rowsLabel}`} description={t.rowsDesc} fields={t.rowsFields} minRows={1} maxRows={4} defaultValue={[{ name: 'Олена Коваль', role: 'lead' }]} required />
        </Match>
        <Match when={props.kind === 'cascading-select'}>
          <CascadingSelect label={`Solid: ${t.cascadeLabel}`} description={t.cascadeDesc} levels={levels} required />
        </Match>
        <Match when={props.kind === 'password-field'}>
          <PasswordField name="password" label={`Solid: ${t.passwordLabel}`} description={t.passwordDesc} purpose="new-password" rules={t.passwordRules} required />
        </Match>
        <Match when={props.kind === 'choice-cards'}>
          <ChoiceCards name="format" label={`Solid: ${t.choiceLabel}`} options={t.choiceOptions} defaultValue={['online']} required />
        </Match>
        <Match when={props.kind === 'survey-grid'}>
          <SurveyGrid name="survey" label={`Solid: ${t.surveyLabel}`} questions={t.surveyQuestions} scale={t.surveyScale} required />
        </Match>
        <Match when={props.kind === 'rating'}>
          <Rating name="score" label={`Solid: ${t.ratingLabel}`} max={5} allowClear defaultValue={4} required />
        </Match>
        <Match when={props.kind === 'unit-field'}>
          <UnitField name="qty" unitName="unit" label={`Solid: ${t.unitLabel}`} units={t.units} defaultValue="12.5" defaultUnit="kg" required />
        </Match>
        <Match when={props.kind === 'ukrainian-name-field'}>
          <UkrainianNameField name="student" label={`Solid: ${t.ukNameLabel}`} description={t.ukNameDesc} labels={t.ukNameLabels} required />
        </Match>
        <Match when={props.kind === 'address-field'}>
          <AddressField name="address" label={`Solid: ${t.addressLabel}`} labels={t.addressLabels} required />
        </Match>
        <Match when={props.kind === 'consent-field'}>
          <ConsentField name="consent" text={t.consentText} version={t.consentVersion} />
        </Match>
        <Match when={props.kind === 'slug-field'}>
          <div style="display:grid;gap:0.5rem">
            <label style="display:grid;gap:0.25rem;font-size:0.875rem">
              <span>{t.slugTitleLabel}</span>
              <input
                type="text"
                value={slugTitle()}
                onInput={e => setSlugTitle(e.currentTarget.value)}
                style="padding:0.5rem;border-radius:0.5rem;border:1px solid var(--um-default-300)"
              />
            </label>
            <SlugField name="slug" label={`Solid: ${t.slugLabel}`} prefix="https://courses.edu.ua/" source={slugTitle()} required />
          </div>
        </Match>
      </Switch>
      <div style="display:flex;gap:0.5rem">
        <button type="submit">{t.submit}</button>
        <button type="reset">{t.reset}</button>
      </div>
      <p role="status" style="margin:0">{status()}</p>
    </form>
  )
}
