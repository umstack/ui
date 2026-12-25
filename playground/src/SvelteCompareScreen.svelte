<script lang="ts">
  import { Alert } from '@umstack/svelte/alert'
  import { Button } from '@umstack/svelte/button'
  import { Checkbox } from '@umstack/svelte/checkbox'
  import { Input } from '@umstack/svelte/input'
  import { Select } from '@umstack/svelte/select'
  import { Switch } from '@umstack/svelte/switch'
  import { getCompareScreenCopy, trackLabelFor } from './compare-screen-data'
  import type { Locale } from './i18n'

  let { locale }: { locale: Locale } = $props()
  const copy = $derived(getCompareScreenCopy(locale))

  let student = $state('')
  let track = $state('web')
  let reminders = $state(true)
  let terms = $state(false)
  let studentError = $state('')
  let statusKind = $state<'idle' | 'error' | 'saved'>('idle')
  let statusText = $state('')

  $effect(() => {
    if (studentError && student.trim()) studentError = ''
  })

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault()
    const trimmed = student.trim()
    studentError = trimmed ? '' : copy.studentError
    if (!trimmed || !terms) {
      statusKind = 'error'
      statusText = !trimmed ? copy.studentError : copy.termsError
      return
    }
    statusKind = 'saved'
    statusText = copy.savedBody(trimmed, trackLabelFor(copy.tracks, track), reminders)
  }

  function handleReset() {
    student = ''
    track = 'web'
    reminders = true
    terms = false
    studentError = ''
    statusKind = 'idle'
    statusText = ''
  }
</script>

<form class="compare-screen__form" novalidate onsubmit={handleSubmit} onreset={handleReset}>
  <h3 class="compare-screen__heading">{copy.heading}</h3>
  <Input
    variant="bordered"
    name="student"
    label={copy.studentLabel}
    placeholder={copy.studentPlaceholder}
    bind:value={student}
    errorMessage={studentError || undefined}
    required
  />
  <Select
    variant="bordered"
    name="track"
    label={copy.trackLabel}
    bind:value={track}
    defaultValue="web"
    options={copy.tracks}
  />
  <Switch name="reminders" bind:checked={reminders} defaultChecked>{copy.remindersLabel}</Switch>
  <Checkbox name="terms" bind:checked={terms} required>{copy.termsLabel}</Checkbox>
  <div class="compare-screen__actions">
    <Button type="submit" color="primary">{copy.submitLabel}</Button>
    <Button type="reset" variant="bordered">{copy.resetLabel}</Button>
  </div>
  {#if statusKind === 'saved'}
    <Alert color="success" title={copy.savedTitle}>{statusText}</Alert>
  {:else if statusKind === 'error'}
    <Alert color="danger" title={copy.errorTitle}>{statusText}</Alert>
  {/if}
</form>
