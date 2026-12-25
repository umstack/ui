<script lang="ts">
  import { Button } from '@umstack/svelte/button'
  import { Card, CardBody } from '@umstack/svelte/card'
  import { Checkbox } from '@umstack/svelte/checkbox'
  import { Chip } from '@umstack/svelte/chip'
  import { Progress } from '@umstack/svelte/progress'
  import ScreenFrame from '../ScreenFrame.svelte'
  import { focusAfterUpdate, nextLevel, type ScreenProps } from '../screen'
  import { describeOnboarding, loadOnboarding, onboardingTexts, restartOnboarding, setStep, startOnboarding, type OnboardingStep } from './onboarding'

  let { locale = 'en', headingLevel = 1, load = loadOnboarding }: ScreenProps<OnboardingStep[]> = $props()

  let root = $state<HTMLElement>()
  let list = $state.raw(startOnboarding())
  const texts = $derived(onboardingTexts[locale])
  const view = $derived(describeOnboarding(list, locale))
  const heading = $derived(`h${nextLevel(headingLevel)}`)

  function restart() {
    list = restartOnboarding(list, locale)
    focusAfterUpdate(() => root, '[data-focus]')
  }
</script>

<ScreenFrame {...texts} message={list.message} {locale} {headingLevel} {load} onData={steps => { list = startOnboarding(steps) }}>
  <div bind:this={root} class="screen-stack">
    <Progress label={texts.progress} value={view.percent} valueLabel={view.progress} showValueLabel />
    <div role="status">
      {#if view.finished}
        <Card>
          <CardBody>
            <div class="screen-stack">
              <svelte:element this={heading} class="screen-heading">{view.finished.title}</svelte:element>
              <p>{view.finished.text}</p>
            </div>
          </CardBody>
        </Card>
      {/if}
    </div>
    <svelte:element this={heading} class="screen-heading" tabindex="-1" data-focus>{texts.steps}</svelte:element>
    <ol class="screen-list">
      {#each list.steps as step (step.id)}
        <li aria-current={step.id === view.next ? 'step' : undefined}>
          <div class="screen-stack">
            <div class="screen-row">
              <Checkbox checked={step.status === 'done'} lineThrough onValueChange={checked => { list = setStep(list, step.id, checked ? 'done' : 'open') }}>{step.title}</Checkbox>
              {#if step.id === view.next}<Chip size="sm" variant="flat" color="primary">{texts.next}</Chip>{/if}
              {#if step.optional}<Chip size="sm" variant="flat">{step.status === 'skipped' ? texts.skipped : texts.optional}</Chip>{/if}
            </div>
            <p class="screen-text">{step.text}</p>
          </div>
          <div class="screen-row">
            {#if step.status === 'open'}<Button size="sm" href={step.href}>{step.action}</Button>{/if}
            {#if step.optional && step.status !== 'done'}
              <Button
                size="sm"
                variant="light"
                aria-label={step.status === 'skipped' ? texts.restoreOf(step.title) : texts.skipOf(step.title)}
                onclick={() => { list = setStep(list, step.id, step.status === 'skipped' ? 'open' : 'skipped') }}
              >
                {step.status === 'skipped' ? texts.restore : texts.skip}
              </Button>
            {/if}
          </div>
        </li>
      {/each}
    </ol>
    <div class="screen-row"><Button variant="light" onclick={restart}>{texts.again}</Button></div>
  </div>
</ScreenFrame>
