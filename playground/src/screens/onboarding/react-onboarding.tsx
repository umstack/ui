/** @jsxImportSource react */
import { useRef, useState } from 'react'
import { Button } from '@umstack/react/button'
import { Card, CardBody } from '@umstack/react/card'
import { Checkbox } from '@umstack/react/checkbox'
import { Chip } from '@umstack/react/chip'
import { Progress } from '@umstack/react/progress'
import { ScreenFrame, ScreenHeading } from '../react-screen'
import { focusAfterUpdate, nextLevel, type ScreenProps } from '../screen'
import { describeOnboarding, loadOnboarding, onboardingTexts, restartOnboarding, setStep, startOnboarding, type OnboardingStep } from './onboarding'

export function OnboardingScreen({ locale = 'en', headingLevel = 1, load = loadOnboarding }: ScreenProps<OnboardingStep[]>) {
  const texts = onboardingTexts[locale]
  const root = useRef<HTMLDivElement>(null)
  const [state, setState] = useState(() => startOnboarding())
  const { percent, next, progress, finished } = describeOnboarding(state, locale)
  const level = nextLevel(headingLevel)

  return (
    <ScreenFrame {...texts} message={state.message} locale={locale} headingLevel={headingLevel} load={load} onData={steps => setState(startOnboarding(steps))}>
      <div ref={root} className="screen-stack">
        <Progress label={texts.progress} value={percent} valueLabel={progress} showValueLabel />
        <div role="status">
          {finished && (
            <Card>
              <CardBody>
                <div className="screen-stack">
                  <ScreenHeading level={level}>{finished.title}</ScreenHeading>
                  <p>{finished.text}</p>
                </div>
              </CardBody>
            </Card>
          )}
        </div>
        <ScreenHeading level={level} focusTarget>{texts.steps}</ScreenHeading>
        <ol className="screen-list">
          {state.steps.map(step => (
            <li key={step.id} aria-current={step.id === next ? 'step' : undefined}>
              <div className="screen-stack">
                <div className="screen-row">
                  <Checkbox checked={step.status === 'done'} lineThrough onValueChange={checked => setState(setStep(state, step.id, checked ? 'done' : 'open'))}>{step.title}</Checkbox>
                  {step.id === next && <Chip size="sm" variant="flat" color="primary">{texts.next}</Chip>}
                  {step.optional && <Chip size="sm" variant="flat">{step.status === 'skipped' ? texts.skipped : texts.optional}</Chip>}
                </div>
                <p className="screen-text">{step.text}</p>
              </div>
              <div className="screen-row">
                {step.status === 'open' && <Button size="sm" href={step.href}>{step.action}</Button>}
                {step.optional && step.status !== 'done' && (
                  <Button
                    size="sm"
                    variant="light"
                    aria-label={step.status === 'skipped' ? texts.restoreOf(step.title) : texts.skipOf(step.title)}
                    onClick={() => setState(setStep(state, step.id, step.status === 'skipped' ? 'open' : 'skipped'))}
                  >
                    {step.status === 'skipped' ? texts.restore : texts.skip}
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ol>
        <div className="screen-row">
          <Button
            variant="light"
            onClick={() => {
              setState(restartOnboarding(state, locale))
              focusAfterUpdate(() => root.current, '[data-focus]')
            }}
          >
            {texts.again}
          </Button>
        </div>
      </div>
    </ScreenFrame>
  )
}
