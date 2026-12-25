<script lang="ts">
  import { Alert } from '@umstack/svelte/alert'
  import { Button } from '@umstack/svelte/button'
  import { Card, CardBody, CardFooter, CardHeader } from '@umstack/svelte/card'
  import { Checkbox } from '@umstack/svelte/checkbox'
  import { Input } from '@umstack/svelte/input'
  import { Select } from '@umstack/svelte/select'
  import type { SelectOption } from '@umstack/core/types'

  let { uk = false }: { uk?: boolean } = $props()

  let fullName = $state('')
  let track = $state('frontend')
  let accepted = $state(false)
  let error = $state('')
  let confirmation = $state('')

  const tracks = $derived<SelectOption[]>(
    uk
      ? [
          { value: 'frontend', label: 'Архітектура фронтенду' },
          { value: 'systems', label: 'Системне програмування' },
          { value: 'security', label: 'Веббезпека' },
        ]
      : [
          { value: 'frontend', label: 'Frontend Architecture' },
          { value: 'systems', label: 'Systems Programming' },
          { value: 'security', label: 'Web Security' },
        ],
  )

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault()
    if (!fullName.trim()) {
      error = uk ? 'Введіть імʼя перед надсиланням.' : 'Enter your name before submitting.'
      confirmation = ''
      return
    }
    if (!accepted) {
      error = uk ? 'Підтвердіть участь у воркшопі.' : 'Accept the workshop terms to register.'
      confirmation = ''
      return
    }
    error = ''
    confirmation = uk
      ? `Зареєстровано: ${fullName.trim()} (${track}).`
      : `Registered ${fullName.trim()} for ${track}.`
  }
</script>

<form method="POST" onsubmit={handleSubmit} novalidate>
  <Card>
    <CardHeader>
      <strong>{uk ? 'SvelteKit 3 + Svelte 5 Runes (@umstack/svelte)' : 'SvelteKit 3 + Svelte 5 Runes (@umstack/svelte)'}</strong>
    </CardHeader>
    <CardBody>
      <div style="display: grid; gap: 0.875rem;">
        <Input
          name="sveltekitName"
          label={uk ? 'Повне імʼя' : 'Full name'}
          placeholder={uk ? 'Богдан Савченко' : 'Bohdan Savchenko'}
          bind:value={fullName}
          errorMessage={error && !fullName.trim() ? error : undefined}
          required
        />
        <Select name="sveltekitTrack" label={uk ? 'Напрям' : 'Workshop track'} options={tracks} bind:value={track} />
        <Checkbox name="sveltekitAccepted" bind:checked={accepted} required>
          {uk ? 'Підтверджую участь у практикумі' : 'I confirm attendance for the live lab'}
        </Checkbox>
        {#if error && fullName.trim()}
          <Alert color="danger" title={error} />
        {/if}
        {#if confirmation}
          <Alert color="success" title={confirmation} />
        {/if}
      </div>
    </CardBody>
    <CardFooter>
      <Button type="submit" color="primary">{uk ? 'Зареєструватися' : 'Register'}</Button>
    </CardFooter>
  </Card>
</form>
