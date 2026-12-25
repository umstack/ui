<script lang="ts">
  import { Alert } from '@umstack/svelte/alert'
  import { Button } from '@umstack/svelte/button'
  import { Input } from '@umstack/svelte/input'
  import ScreenFrame from '../ScreenFrame.svelte'
  import { focusAfterUpdate, nextLevel, type ScreenProps } from '../screen'
  import { authFocus, authForm, authTexts, changeAuth, goToAuth, loadAuth, sampleAuth, startAuth, submitAuth, type AuthData, type AuthInput, type AuthState } from './auth'

  let { locale = 'en', headingLevel = 1, load = loadAuth }: ScreenProps<AuthData> = $props()

  let root = $state<HTMLElement>()
  let data = $state.raw(sampleAuth)
  let auth = $state.raw(startAuth())
  const texts = $derived(authTexts[locale])
  const step = $derived(texts.steps[auth.step])
  const form = $derived(authForm(auth.step, locale))

  function show(next: AuthState) {
    focusAfterUpdate(() => root, authFocus(auth, next))
    auth = next
  }
</script>

<ScreenFrame {...texts} message={auth.message} {locale} {headingLevel} {load} onData={loaded => { data = loaded }}>
  <div bind:this={root} class="screen-stack screen-narrow">
    <svelte:element this={`h${nextLevel(headingLevel)}`} class="screen-heading" tabindex="-1" data-focus>{step.title}</svelte:element>
    <p class="screen-text">{step.text}</p>
    {#key auth.step}
      <form
        class="screen-stack"
        novalidate
        onsubmit={event => {
          event.preventDefault()
          show(submitAuth(auth, data, locale))
        }}
      >
        {#each form.fields as field (field.name)}
          <Input
            label={field.label}
            name={field.name}
            type={field.type}
            autoComplete={field.autocomplete as AuthInput['autocomplete'] & 'username'}
            description={field.hint}
            errorMessage={auth.errors[field.name]}
            clearable={false}
            bind:value={() => auth.values[field.name], value => { auth = changeAuth(auth, field.name, value ?? '') }}
          />
        {/each}
        {#if auth.formError}<Alert color="danger">{auth.formError}</Alert>{/if}
        <Button type="submit" color="primary" fullWidth>{step.submit}</Button>
      </form>
    {/key}
    {#each form.links as link (link.step)}
      <Button variant="light" onclick={() => show(goToAuth(auth, link.step))}>{link.label}</Button>
    {/each}
    <p class="screen-text">{texts.sample(data)}</p>
  </div>
</ScreenFrame>
