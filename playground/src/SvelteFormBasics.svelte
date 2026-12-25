<script lang="ts">
  import { AddressField } from '@umstack/svelte/address-field'
  import { CascadingSelect } from '@umstack/svelte/cascading-select'
  import { ChoiceCards } from '@umstack/svelte/choice-cards'
  import { ConsentField } from '@umstack/svelte/consent-field'
  import { PasswordField } from '@umstack/svelte/password-field'
  import { Rating } from '@umstack/svelte/rating'
  import { RepeatableRows } from '@umstack/svelte/repeatable-rows'
  import { SlugField } from '@umstack/svelte/slug-field'
  import { SurveyGrid } from '@umstack/svelte/survey-grid'
  import { TagInput } from '@umstack/svelte/tag-input'
  import { UkrainianNameField } from '@umstack/svelte/ukrainian-name-field'
  import { UnitField } from '@umstack/svelte/unit-field'
  import { createAcademicLevels, formBasicsTexts } from './form-basics-examples'
  import type { FormBasicsSlug } from './remix-form-basics'

  let { kind }: { kind: FormBasicsSlug } = $props()

  const t = formBasicsTexts()
  const levels = createAcademicLevels(t.uk)
  let status = $state(t.notSubmitted)
  let slugTitle = $state(t.slugDefaultTitle)

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault()
    const summary = [...new FormData(event.currentTarget as HTMLFormElement).entries()]
      .map(([k, v]) => `${k}=${String(v)}`)
      .join(', ')
    status = `${t.submitted}: ${summary || '—'}`
  }

  function handleReset() {
    slugTitle = t.slugDefaultTitle
    status = t.notSubmitted
  }
</script>

<form
  style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:34rem"
  onsubmit={handleSubmit}
  onreset={handleReset}
>
  {#if kind === 'tag-input'}
    <TagInput name="emails" type="email" label={`Svelte: ${t.tagLabel}`} description={t.tagDesc} placeholder={t.tagPlaceholder} defaultValue={['anna@edu.ua']} required />
  {:else if kind === 'repeatable-rows'}
    <RepeatableRows name="team" label={`Svelte: ${t.rowsLabel}`} description={t.rowsDesc} fields={t.rowsFields} minRows={1} maxRows={4} defaultValue={[{ name: 'Олена Коваль', role: 'lead' }]} required />
  {:else if kind === 'cascading-select'}
    <CascadingSelect label={`Svelte: ${t.cascadeLabel}`} description={t.cascadeDesc} {levels} required />
  {:else if kind === 'password-field'}
    <PasswordField name="password" label={`Svelte: ${t.passwordLabel}`} description={t.passwordDesc} purpose="new-password" rules={t.passwordRules} required />
  {:else if kind === 'choice-cards'}
    <ChoiceCards name="format" label={`Svelte: ${t.choiceLabel}`} options={t.choiceOptions} defaultValue={['online']} required />
  {:else if kind === 'survey-grid'}
    <SurveyGrid name="survey" label={`Svelte: ${t.surveyLabel}`} questions={t.surveyQuestions} scale={t.surveyScale} required />
  {:else if kind === 'rating'}
    <Rating name="score" label={`Svelte: ${t.ratingLabel}`} max={5} allowClear defaultValue={4} required />
  {:else if kind === 'unit-field'}
    <UnitField name="qty" unitName="unit" label={`Svelte: ${t.unitLabel}`} units={t.units} defaultValue="12.5" defaultUnit="kg" required />
  {:else if kind === 'ukrainian-name-field'}
    <UkrainianNameField name="student" label={`Svelte: ${t.ukNameLabel}`} description={t.ukNameDesc} labels={t.ukNameLabels} required />
  {:else if kind === 'address-field'}
    <AddressField name="address" label={`Svelte: ${t.addressLabel}`} labels={t.addressLabels} required />
  {:else if kind === 'consent-field'}
    <ConsentField name="consent" text={t.consentText} version={t.consentVersion} />
  {:else if kind === 'slug-field'}
    <div style="display:grid;gap:0.5rem">
      <label style="display:grid;gap:0.25rem;font-size:0.875rem">
        <span>{t.slugTitleLabel}</span>
        <input type="text" bind:value={slugTitle} style="padding:0.5rem;border-radius:0.5rem;border:1px solid var(--um-default-300)" />
      </label>
      <SlugField name="slug" label={`Svelte: ${t.slugLabel}`} prefix="https://courses.edu.ua/" source={slugTitle} required />
    </div>
  {/if}
  <div style="display:flex;gap:0.5rem">
    <button type="submit">{t.submit}</button>
    <button type="reset">{t.reset}</button>
  </div>
  <p role="status" style="margin:0">{status}</p>
</form>
