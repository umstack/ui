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
  class="fb-demo-stack"
  onsubmit={handleSubmit}
  onreset={handleReset}
>
  {#if kind === 'tag-input'}
    <TagInput labels={t.labels.tagInput} name="emails" type="email" label={`Svelte: ${t.tagLabel}`} description={t.tagDesc} placeholder={t.tagPlaceholder} defaultValue={['anna@edu.ua']} required />
  {:else if kind === 'repeatable-rows'}
    <RepeatableRows labels={t.labels.repeatableRows} name="team" label={`Svelte: ${t.rowsLabel}`} description={t.rowsDesc} fields={t.rowsFields} minRows={1} maxRows={4} defaultValue={t.rowsDefault} required />
  {:else if kind === 'cascading-select'}
    <CascadingSelect labels={t.labels.cascadingSelect} label={`Svelte: ${t.cascadeLabel}`} description={t.cascadeDesc} {levels} required />
  {:else if kind === 'password-field'}
    <PasswordField labels={t.labels.passwordField} name="password" label={`Svelte: ${t.passwordLabel}`} description={t.passwordDesc} purpose="new-password" rules={t.passwordRules} required />
  {:else if kind === 'choice-cards'}
    <ChoiceCards labels={t.labels.choiceCards} name="format" label={`Svelte: ${t.choiceLabel}`} options={t.choiceOptions} defaultValue={['online']} required />
  {:else if kind === 'survey-grid'}
    <SurveyGrid labels={t.labels.surveyGrid} name="survey" label={`Svelte: ${t.surveyLabel}`} questions={t.surveyQuestions} scale={t.surveyScale} required />
  {:else if kind === 'rating'}
    <Rating labels={t.labels.rating} name="score" label={`Svelte: ${t.ratingLabel}`} max={5} allowClear defaultValue={4} required />
  {:else if kind === 'unit-field'}
    <UnitField labels={t.labels.unitField} name="qty" unitName="unit" label={`Svelte: ${t.unitLabel}`} units={t.units} defaultValue="12.5" defaultUnit="kg" required />
  {:else if kind === 'ukrainian-name-field'}
    <UkrainianNameField labels={t.labels.ukrainianNameField} name="student" label={`Svelte: ${t.ukNameLabel}`} description={t.ukNameDesc} required />
  {:else if kind === 'address-field'}
    <AddressField labels={t.labels.addressField} name="address" label={`Svelte: ${t.addressLabel}`} required />
  {:else if kind === 'consent-field'}
    <ConsentField labels={t.labels.consentField} name="consent" text={t.consentText} version={t.consentVersion} />
  {:else if kind === 'slug-field'}
    <div class="fb-demo-stack">
      <label class="fb-demo-title">
        <span>{t.slugTitleLabel}</span>
        <input type="text" bind:value={slugTitle} />
      </label>
      <SlugField labels={t.labels.slugField} name="slug" label={`Svelte: ${t.slugLabel}`} prefix="https://courses.edu.ua/" source={slugTitle} required />
    </div>
  {/if}
  <div class="fb-demo-actions">
    <button type="submit">{t.submit}</button>
    <button type="reset">{t.reset}</button>
  </div>
  <p class="fb-demo-note" role="status">{status}</p>
</form>
