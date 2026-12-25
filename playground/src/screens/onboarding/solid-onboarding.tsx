/** @jsxImportSource @solidjs/web */
import { createMemo, createSignal, For, Show } from 'solid-js'
import { Button } from '@umstack/solid/button'
import { Card, CardBody } from '@umstack/solid/card'
import { Checkbox } from '@umstack/solid/checkbox'
import { Chip } from '@umstack/solid/chip'
import { Progress } from '@umstack/solid/progress'
import { ScreenFrame, ScreenHeading } from '../solid-screen'
import { focusAfterUpdate, nextLevel, type ScreenProps } from '../screen'
import { describeOnboarding, loadOnboarding, onboardingTexts, restartOnboarding, setStep, startOnboarding, type OnboardingStep } from './onboarding'

export function OnboardingScreen(props: ScreenProps<OnboardingStep[]>) {
  const locale = () => props.locale ?? 'en'
  const level = () => nextLevel(props.headingLevel ?? 1)
  const texts = () => onboardingTexts[locale()]
  let root: HTMLDivElement | undefined
  const [state, setState] = createSignal(startOnboarding())
  const view = createMemo(() => describeOnboarding(state(), locale()))

  return (
    <ScreenFrame {...texts()} message={state().message} locale={locale()} headingLevel={props.headingLevel ?? 1} load={props.load ?? loadOnboarding} onData={steps => setState(startOnboarding(steps))}>
      <div ref={root} class="screen-stack">
        <Progress label={texts().progress} value={view().percent} valueLabel={view().progress} showValueLabel />
        <div role="status">
          <Show when={view().finished}>
            {finished => (
              <Card>
                <CardBody>
                  <div class="screen-stack">
                    <ScreenHeading level={level()}>{finished().title}</ScreenHeading>
                    <p>{finished().text}</p>
                  </div>
                </CardBody>
              </Card>
            )}
          </Show>
        </div>
        <ScreenHeading level={level()} focusTarget>{texts().steps}</ScreenHeading>
        <ol class="screen-list">
          <For each={state().steps} keyed={step => step.id}>
            {step => (
              <li aria-current={step().id === view().next ? 'step' : undefined}>
                <div class="screen-stack">
                  <div class="screen-row">
                    <Checkbox checked={step().status === 'done'} lineThrough onValueChange={checked => setState(setStep(state(), step().id, checked ? 'done' : 'open'))}>{step().title}</Checkbox>
                    <Show when={step().id === view().next}><Chip size="sm" variant="flat" color="primary">{texts().next}</Chip></Show>
                    <Show when={step().optional}><Chip size="sm" variant="flat">{step().status === 'skipped' ? texts().skipped : texts().optional}</Chip></Show>
                  </div>
                  <p class="screen-text">{step().text}</p>
                </div>
                <div class="screen-row">
                  <Show when={step().status === 'open'}><Button size="sm" href={step().href}>{step().action}</Button></Show>
                  <Show when={step().optional && step().status !== 'done'}>
                    <Button
                      size="sm"
                      variant="light"
                      aria-label={step().status === 'skipped' ? texts().restoreOf(step().title) : texts().skipOf(step().title)}
                      onClick={() => setState(setStep(state(), step().id, step().status === 'skipped' ? 'open' : 'skipped'))}
                    >
                      {step().status === 'skipped' ? texts().restore : texts().skip}
                    </Button>
                  </Show>
                </div>
              </li>
            )}
          </For>
        </ol>
        <div class="screen-row">
          <Button
            variant="light"
            onClick={() => {
              setState(restartOnboarding(state(), locale()))
              focusAfterUpdate(() => root, '[data-focus]')
            }}
          >
            {texts().again}
          </Button>
        </div>
      </div>
    </ScreenFrame>
  )
}
