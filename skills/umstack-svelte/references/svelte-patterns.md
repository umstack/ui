# Svelte 5 composition with umstack

Import `@umstack/core/css` once at the root entry or layout, then compose `@umstack/svelte` components with runes and `{#snippet}`:

```svelte
<script lang="ts">
  import { Button } from '@umstack/svelte/button'
  import { Input } from '@umstack/svelte/input'
  import { Modal, ModalBody, ModalFooter, ModalHeader } from '@umstack/svelte/modal'
  import { Pagination } from '@umstack/svelte/pagination'

  let email = $state('')
  let open = $state(false)
  let page = $state(1)

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault()
    open = true
  }
</script>

<form onsubmit={handleSubmit}>
  <Input
    name="email"
    type="email"
    label="Work email"
    bind:value={email}
    required
  />
  <Button type="submit" color="primary" disabled={!email.trim()}>
    Send invite
  </Button>
</form>

<Pagination total={12} {page} onPageChange={(next) => { page = next }} showControls />

<Modal bind:open>
  <ModalHeader>Invitation sent</ModalHeader>
  <ModalBody>We sent an invite to {email}.</ModalBody>
  <ModalFooter>
    <Button variant="light" onclick={() => { open = false }}>Done</Button>
  </ModalFooter>
</Modal>
```

Key checks:

- `Input` uses `bind:value` and `Modal` uses `bind:open`; `Pagination` uses `{page}` + `onPageChange`.
- Native DOM events use Svelte 5 `onclick` / `onsubmit` props rather than deprecated `on:click`.
- `Button` inside `<form>` explicitly passes `type="submit"`.
