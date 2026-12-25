import { focusAfterUpdate, nextLevel, type ScreenProps } from '../screen'
import { button, heading, mountScreenFrame, node, onDetail, setAttributes, setFieldValue } from '../web-screen'
import { authFocus, authForm, authTexts, changeAuth, goToAuth, loadAuth, startAuth, submitAuth, type AuthData, type AuthState } from './auth'

/** Draws the screen into `host`. Returns a function that removes it. */
export function mountAuthScreen(host: HTMLElement, { locale = 'en', headingLevel = 1, load = loadAuth }: ScreenProps<AuthData> = {}): () => void {
  const texts = authTexts[locale]
  const frame = mountScreenFrame(host, {
    ...texts,
    locale,
    headingLevel,
    load,
    content: data => {
      let auth = startAuth()
      const root = node('div', { class: 'screen-stack screen-narrow' })

      const show = (next: AuthState) => {
        const target = authFocus(auth, next)
        const isNewStep = next.step !== auth.step
        auth = next
        frame.setMessage(auth.message)
        if (isNewStep) draw()
        else drawErrors()
        focusAfterUpdate(() => root, target)
      }
      let drawErrors = () => {}

      const draw = () => {
        const step = texts.steps[auth.step]
        const { fields, links } = authForm(auth.step, locale)
        const inputs = fields.map(field => {
          const input = node('um-input', {
            label: field.label,
            name: field.name,
            type: field.type,
            autocomplete: field.autocomplete,
            description: field.hint,
            clearable: 'false',
            value: auth.values[field.name],
          })
          onDetail<{ value: string }>(input, 'um-value-change', ({ value }) => {
            auth = changeAuth(auth, field.name, value)
            drawErrors()
          })
          return { field, input }
        })
        const formError = node('div')
        drawErrors = () => {
          for (const { field, input } of inputs) {
            setAttributes(input, { 'error-message': auth.errors[field.name] })
            setFieldValue(input, auth.values[field.name])
          }
          formError.replaceChildren(...(auth.formError ? [node('um-alert', { color: 'danger' }, auth.formError)] : []))
        }
        const form = node('form', { class: 'screen-stack', novalidate: true },
          ...inputs.map(({ input }) => input),
          formError,
          button(step.submit, { type: 'submit', color: 'primary', 'full-width': true }))
        form.addEventListener('submit', event => {
          event.preventDefault()
          show(submitAuth(auth, data, locale))
        })
        root.replaceChildren(
          heading(nextLevel(headingLevel), step.title, { class: 'screen-heading', tabindex: '-1', 'data-focus': true }),
          node('p', { class: 'screen-text' }, step.text),
          form,
          ...links.map(link => button(link.label, { variant: 'light' }, () => show(goToAuth(auth, link.step)))),
          node('p', { class: 'screen-text' }, texts.sample(data)),
        )
      }
      draw()
      return [root]
    },
  })
  return frame.remove
}
