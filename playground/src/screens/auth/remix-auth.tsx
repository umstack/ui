/** @jsxImportSource @remix-run/component */
import { on, ref, type Handle } from '@remix-run/component'
import { Alert } from '@umstack/remix/alert'
import { Button } from '@umstack/remix/button'
import { Input } from '@umstack/remix/input'
import { ScreenFrame, ScreenHeading } from '../remix-screen'
import { focusAfterUpdate, nextLevel, type ScreenProps } from '../screen'
import { authFocus, authForm, authTexts, changeAuth, goToAuth, loadAuth, sampleAuth, startAuth, submitAuth, type AuthData, type AuthState } from './auth'

export function AuthScreen(handle: Handle<ScreenProps<AuthData>>) {
  let root: HTMLElement | undefined
  let data = sampleAuth
  let auth = startAuth()
  const setAuth = (next: AuthState) => {
    auth = next
    void handle.update()
  }
  const show = (next: AuthState) => {
    const target = authFocus(auth, next)
    setAuth(next)
    focusAfterUpdate(() => root, target)
  }

  return () => {
    const { locale = 'en', headingLevel = 1, load = loadAuth } = handle.props
    const texts = authTexts[locale]
    const step = texts.steps[auth.step]
    const form = authForm(auth.step, locale)
    return (
      <ScreenFrame
        {...texts}
        message={auth.message}
        locale={locale}
        headingLevel={headingLevel}
        load={load}
        onData={(loaded: AuthData) => { data = loaded }}
      >
        <div class="screen-stack screen-narrow" mix={ref((node: HTMLElement) => { root = node })}>
          <ScreenHeading level={nextLevel(headingLevel)} focusTarget>{step.title}</ScreenHeading>
          <p class="screen-text">{step.text}</p>
          <form
            key={auth.step}
            class="screen-stack"
            noValidate
            mix={on('submit', event => {
              event.preventDefault()
              show(submitAuth(auth, data, locale))
            })}
          >
            {form.fields.map(field => (
              <Input
                key={field.name}
                setup={{ type: field.type, autoComplete: field.autocomplete, labelPlacement: 'outside', clearable: false }}
                label={field.label}
                name={field.name}
                description={field.hint}
                errorMessage={auth.errors[field.name]}
                value={auth.values[field.name]}
                onValueChange={(value: string) => setAuth(changeAuth(auth, field.name, value))}
              />
            ))}
            {auth.formError ? <Alert setup={{ color: 'danger' }}>{auth.formError}</Alert> : null}
            <Button setup={{ type: 'submit', color: 'primary', fullWidth: true }}>{step.submit}</Button>
          </form>
          {form.links.map(link => (
            <Button key={link.step} setup={{ variant: 'light' }} mix={on('click', () => show(goToAuth(auth, link.step)))}>{link.label}</Button>
          ))}
          <p class="screen-text">{texts.sample(data)}</p>
        </div>
      </ScreenFrame>
    )
  }
}
