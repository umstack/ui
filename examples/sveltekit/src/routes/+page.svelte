<script lang="ts">
  import { enhance } from '$app/forms'
  import { Alert } from '@umstack/svelte/alert'
  import { Button } from '@umstack/svelte/button'
  import { Card, CardBody, CardFooter, CardHeader } from '@umstack/svelte/card'
  import { Checkbox } from '@umstack/svelte/checkbox'
  import { Input } from '@umstack/svelte/input'
  import { Select } from '@umstack/svelte/select'
  import { tracks } from '#lib/tracks.ts'
  import type { PageProps } from './$types'

  // `form` is the answer of the action in +page.server.ts. The page works the same without JavaScript.
  let { form }: PageProps = $props()
</script>

<form method="POST" {@attach enhance()} novalidate>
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
          value={form?.values?.fullName ?? ''}
          errorMessage={form?.errors?.fullName}
          required
        />
        <Select
          name="track"
          label="Workshop track"
          options={tracks}
          value={form?.values?.track ?? 'frontend'}
          errorMessage={form?.errors?.track}
        />
        <Checkbox name="accepted" checked={form?.values?.accepted ?? false} required>
          I confirm attendance for the live lab
        </Checkbox>
        {#if form?.errors?.accepted}
          <Alert color="danger" title={form.errors.accepted} />
        {/if}
        {#if form?.registered}
          <Alert color="success" title={form.registered} />
        {/if}
      </div>
    </CardBody>
    <CardFooter>
      <Button type="submit" color="primary">Register</Button>
    </CardFooter>
  </Card>
</form>
