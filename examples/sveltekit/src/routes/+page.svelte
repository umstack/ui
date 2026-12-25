<script lang="ts">
  import { Alert } from '@umstack/svelte/alert'
  import { Button } from '@umstack/svelte/button'
  import { Card, CardBody, CardFooter, CardHeader } from '@umstack/svelte/card'
  import { Checkbox } from '@umstack/svelte/checkbox'
  import { Input } from '@umstack/svelte/input'
  import { Select } from '@umstack/svelte/select'
  import type { SelectOption } from '@umstack/core/types'

  let fullName = $state('')
  let track = $state('frontend')
  let accepted = $state(false)
  let error = $state('')
  let confirmation = $state('')

  const tracks: SelectOption[] = [
    { value: 'frontend', label: 'Frontend Architecture' },
    { value: 'systems', label: 'Systems Programming' },
    { value: 'security', label: 'Web Security' },
  ]

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault()
    if (!fullName.trim()) {
      error = 'Enter your name before submitting.'
      confirmation = ''
      return
    }
    if (!accepted) {
      error = 'Accept the workshop terms to register.'
      confirmation = ''
      return
    }
    error = ''
    confirmation = `Registered ${fullName.trim()} for ${track}.`
  }
</script>

<form method="POST" onsubmit={handleSubmit} novalidate>
  <Card>
    <CardHeader>
      <h1 style="margin: 0; font-size: 1.25rem;">umstack + SvelteKit 3</h1>
    </CardHeader>
    <CardBody>
      <div style="display: grid; gap: 1rem;">
        <Input
          name="fullName"
          label="Full name"
          placeholder="Bohdan Savchenko"
          bind:value={fullName}
          errorMessage={error && !fullName.trim() ? error : undefined}
          required
        />
        <Select name="track" label="Workshop track" options={tracks} bind:value={track} />
        <Checkbox name="accepted" bind:checked={accepted} required>
          I confirm attendance for the live lab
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
      <Button type="submit" color="primary">Register</Button>
    </CardFooter>
  </Card>
</form>
