/** @jsxImportSource react */
import { useRef, useState } from 'react'
import { Alert } from '@umstack/react/alert'
import { Button } from '@umstack/react/button'
import { Input } from '@umstack/react/input'
import { ScreenFrame, ScreenHeading } from '../react-screen'
import { focusAfterUpdate, nextLevel, type ScreenProps } from '../screen'
import { authFocus, authForm, authTexts, changeAuth, goToAuth, loadAuth, sampleAuth, startAuth, submitAuth, type AuthData, type AuthState } from './auth'

export function AuthScreen({ locale = 'en', headingLevel = 1, load = loadAuth }: ScreenProps<AuthData>) {
  const texts = authTexts[locale]
  const root = useRef<HTMLDivElement>(null)
  const [data, setData] = useState(sampleAuth)
  const [auth, setAuth] = useState(startAuth)
  const step = texts.steps[auth.step]
  const form = authForm(auth.step, locale)
  const show = (next: AuthState) => {
    setAuth(next)
    focusAfterUpdate(() => root.current, authFocus(auth, next))
  }

  return (
    <ScreenFrame {...texts} message={auth.message} locale={locale} headingLevel={headingLevel} load={load} onData={setData}>
      <div ref={root} className="screen-stack screen-narrow">
        <ScreenHeading level={nextLevel(headingLevel)} focusTarget>{step.title}</ScreenHeading>
        <p className="screen-text">{step.text}</p>
        <form
          key={auth.step}
          className="screen-stack"
          noValidate
          onSubmit={event => {
            event.preventDefault()
            show(submitAuth(auth, data, locale))
          }}
        >
          {form.fields.map(field => (
            <Input
              key={field.name}
              label={field.label}
              name={field.name}
              type={field.type}
              autocomplete={field.autocomplete}
              description={field.hint}
              errorMessage={auth.errors[field.name]}
              noClear
              value={auth.values[field.name]}
              onValueChange={value => setAuth(current => changeAuth(current, field.name, value))}
            />
          ))}
          {auth.formError && <Alert color="danger">{auth.formError}</Alert>}
          <Button type="submit" color="primary" fullWidth>{step.submit}</Button>
        </form>
        {form.links.map(link => (
          <Button key={link.step} variant="light" onClick={() => show(goToAuth(auth, link.step))}>{link.label}</Button>
        ))}
        <p className="screen-text">{texts.sample(data)}</p>
      </div>
    </ScreenFrame>
  )
}
