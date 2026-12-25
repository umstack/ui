/** @jsxImportSource @solidjs/web */
import { createMemo, createSignal, For, Show } from 'solid-js'
import { Alert } from '@umstack/solid/alert'
import { Button } from '@umstack/solid/button'
import { Input } from '@umstack/solid/input'
import { ScreenFrame, ScreenHeading } from '../solid-screen'
import { focusAfterUpdate, nextLevel, type ScreenProps } from '../screen'
import { authFocus, authForm, authTexts, changeAuth, goToAuth, loadAuth, sampleAuth, startAuth, submitAuth, type AuthData, type AuthState } from './auth'

export function AuthScreen(props: ScreenProps<AuthData>) {
  const locale = () => props.locale ?? 'en'
  const level = () => props.headingLevel ?? 1
  const texts = () => authTexts[locale()]
  let root: HTMLDivElement | undefined
  const [data, setData] = createSignal(sampleAuth)
  const [auth, setAuth] = createSignal(startAuth())
  // Only a new step builds a new form, so typing keeps the fields and the focus.
  const stepName = createMemo(() => auth().step)
  const step = () => texts().steps[stepName()]
  const form = createMemo(() => authForm(stepName(), locale()))
  const show = (next: AuthState) => {
    focusAfterUpdate(() => root, authFocus(auth(), next))
    setAuth(next)
  }

  return (
    <ScreenFrame {...texts()} message={auth().message} locale={locale()} headingLevel={level()} load={props.load ?? loadAuth} onData={setData}>
      <div ref={root} class="screen-stack screen-narrow">
        <ScreenHeading level={nextLevel(level())} focusTarget>{step().title}</ScreenHeading>
        <p class="screen-text">{step().text}</p>
        <form
          class="screen-stack"
          novalidate
          onSubmit={event => {
            event.preventDefault()
            show(submitAuth(auth(), data(), locale()))
          }}
        >
          <For each={form().fields}>
            {field => (
              <Input
                label={field.label}
                name={field.name}
                type={field.type}
                autocomplete={field.autocomplete}
                description={field.hint}
                errorMessage={auth().errors[field.name]}
                clearable={false}
                value={auth().values[field.name]}
                onValueChange={value => setAuth(current => changeAuth(current, field.name, value))}
              />
            )}
          </For>
          <Show when={auth().formError}><Alert color="danger">{auth().formError}</Alert></Show>
          <Button type="submit" color="primary" fullWidth>{step().submit}</Button>
        </form>
        <For each={form().links}>
          {link => <Button variant="light" onClick={() => show(goToAuth(auth(), link.step))}>{link.label}</Button>}
        </For>
        <p class="screen-text">{texts().sample(data())}</p>
      </div>
    </ScreenFrame>
  )
}
