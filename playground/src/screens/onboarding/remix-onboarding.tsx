/** @jsxImportSource @remix-run/component */
import { on, ref, type Handle } from '@remix-run/component'
import { Button } from '@umstack/remix/button'
import { Card, CardBody } from '@umstack/remix/card'
import { Checkbox } from '@umstack/remix/checkbox'
import { Chip } from '@umstack/remix/chip'
import { Progress } from '@umstack/remix/progress'
import { ScreenFrame, ScreenHeading } from '../remix-screen'
import { focusAfterUpdate, nextLevel, type ScreenProps } from '../screen'
import { describeOnboarding, loadOnboarding, onboardingTexts, restartOnboarding, setStep, startOnboarding, type OnboardingState, type OnboardingStep } from './onboarding'

export function OnboardingScreen(handle: Handle<ScreenProps<OnboardingStep[]>>) {
  let root: HTMLElement | undefined
  let state = startOnboarding()
  const setState = (next: OnboardingState) => {
    state = next
    void handle.update()
  }

  return () => {
    const { locale = 'en', headingLevel = 1, load = loadOnboarding } = handle.props
    const texts = onboardingTexts[locale]
    const { percent, next, progress, finished } = describeOnboarding(state, locale)
    const level = nextLevel(headingLevel)
    return (
      <ScreenFrame {...texts} message={state.message} locale={locale} headingLevel={headingLevel} load={load} onData={(steps: OnboardingStep[]) => setState(startOnboarding(steps))}>
        <div class="screen-stack" mix={ref((node: HTMLElement) => { root = node })}>
          <Progress label={texts.progress} value={percent} valueLabel={progress} showValueLabel />
          <div role="status">
            {finished ? (
              <Card>
                <CardBody>
                  <div class="screen-stack">
                    <ScreenHeading level={level}>{finished.title}</ScreenHeading>
                    <p>{finished.text}</p>
                  </div>
                </CardBody>
              </Card>
            ) : null}
          </div>
          <ScreenHeading level={level} focusTarget>{texts.steps}</ScreenHeading>
          <ol class="screen-list">
            {state.steps.map(step => (
              <li key={step.id} aria-current={step.id === next ? 'step' : undefined}>
                <div class="screen-stack">
                  <div class="screen-row">
                    <Checkbox setup={{ lineThrough: true }} checked={step.status === 'done'} onValueChange={(checked: boolean) => setState(setStep(state, step.id, checked ? 'done' : 'open'))}>{step.title}</Checkbox>
                    {step.id === next ? <Chip setup={{ size: 'sm', variant: 'flat', color: 'primary' }}>{texts.next}</Chip> : null}
                    {step.optional ? <Chip setup={{ size: 'sm', variant: 'flat' }}>{step.status === 'skipped' ? texts.skipped : texts.optional}</Chip> : null}
                  </div>
                  <p class="screen-text">{step.text}</p>
                </div>
                <div class="screen-row">
                  {step.status === 'open' ? <Button setup={{ size: 'sm' }} href={step.href}>{step.action}</Button> : null}
                  {step.optional && step.status !== 'done' ? (
                    <Button
                      key="skip"
                      setup={{ size: 'sm', variant: 'light' }}
                      aria-label={step.status === 'skipped' ? texts.restoreOf(step.title) : texts.skipOf(step.title)}
                      mix={on('click', () => setState(setStep(state, step.id, step.status === 'skipped' ? 'open' : 'skipped')))}
                    >
                      {step.status === 'skipped' ? texts.restore : texts.skip}
                    </Button>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
          <div class="screen-row">
            <Button
              setup={{ variant: 'light' }}
              mix={on('click', () => {
                setState(restartOnboarding(state, locale))
                focusAfterUpdate(() => root, '[data-focus]')
              })}
            >
              {texts.again}
            </Button>
          </div>
        </div>
      </ScreenFrame>
    )
  }
}
