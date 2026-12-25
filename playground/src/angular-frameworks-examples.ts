import '@angular/compiler'
import { createComponent, effect, provideZonelessChangeDetection, runInInjectionContext, signal } from '@angular/core'
import { email, form as createForm, minLength, required, submit } from '@angular/forms/signals'
import { createApplication } from '@angular/platform-browser'
import type { SelectOption } from '@umstack/core'
import { UmAlert } from '@umstack/angular/alert'
import { UmButton } from '@umstack/angular/button'
import { UmCheckbox } from '@umstack/angular/checkbox'
import { UmInput } from '@umstack/angular/input'
import { UmSelect } from '@umstack/angular/select'
import { keepWebElementsOut } from './angular-renderer'
import { getContentLocale } from './i18n'

export async function mountAngularSignalFormsDemo(container: HTMLElement): Promise<() => void> {
  const uk = getContentLocale() === 'uk'
  const app = await createApplication({
    providers: [provideZonelessChangeDetection()],
  })
  keepWebElementsOut(app.injector)

  const form = document.createElement('form')
  form.noValidate = true
  form.style.display = 'grid'
  form.style.gap = '0.875rem'

  const refs: { destroy(): void }[] = []
  const mount = <T>(
    component: import('@angular/core').Type<T>,
    inputs: Record<string, unknown>,
    projectableNodes?: Node[][],
  ) => {
    const host = document.createElement('div')
    const ref = createComponent(component, {
      environmentInjector: app.injector,
      hostElement: host,
      projectableNodes,
    })
    for (const [key, value] of Object.entries(inputs)) ref.setInput(key, value)
    app.attachView(ref.hostView)
    refs.push(ref)
    return { ref, host }
  }

  // The first slot of a button is its spinner, and of a checkbox its icon. The text is the second.
  const label = (text: string): Node[][] => [[], [document.createTextNode(text)]]

  const empty = { fullName: '', email: '', department: 'cs', accepted: false }
  const model = signal(empty)
  const saved = signal('')
  const registration = runInInjectionContext(app.injector, () => createForm(model, (path) => {
    required(path.fullName, { message: uk ? 'Введіть повне імʼя.' : 'Enter your full name.' })
    minLength(path.fullName, 2, { message: uk ? 'Введіть щонайменше 2 символи.' : 'Enter at least 2 characters.' })
    required(path.email, { message: uk ? 'Введіть електронну адресу.' : 'Enter your email address.' })
    email(path.email, { message: uk ? 'Введіть правильну адресу.' : 'Enter a valid email address.' })
    required(path.accepted, { message: uk ? 'Погодьтеся з правилами, щоб продовжити.' : 'Accept the policy to continue.' })
  }))
  const errorOf = (field: typeof registration.fullName | typeof registration.email | typeof registration.accepted) =>
    field().touched() ? field().errors()[0]?.message : undefined

  const departments: SelectOption[] = uk
    ? [
        { value: 'cs', label: 'Компʼютерні науки' },
        { value: 'math', label: 'Прикладна математика' },
        { value: 'design', label: 'Дизайн взаємодії' },
      ]
    : [
        { value: 'cs', label: 'Computer Science' },
        { value: 'math', label: 'Applied Mathematics' },
        { value: 'design', label: 'Interaction Design' },
      ]

  const nameField = mount(UmInput, {
    name: 'ngSignalName',
    label: uk ? 'Повне імʼя' : 'Full name',
    placeholder: uk ? 'Олена Коваль' : 'Olena Koval',
    value: empty.fullName,
    required: true,
  })
  const emailField = mount(UmInput, {
    name: 'ngSignalEmail',
    type: 'email',
    label: uk ? 'Електронна пошта' : 'Email',
    placeholder: 'olena@example.ua',
    value: empty.email,
    required: true,
  })
  const deptField = mount(UmSelect, {
    name: 'ngSignalDept',
    label: uk ? 'Кафедра' : 'Department',
    options: departments,
    value: empty.department,
  })
  const termsField = mount(
    UmCheckbox,
    { name: 'ngSignalTerms', checked: empty.accepted, required: true },
    label(uk ? 'Погоджуюсь із політикою реєстрації' : 'I accept the registration policy'),
  )

  const termsError = mount(UmAlert, { color: 'danger' })
  const savedAlert = mount(UmAlert, { color: 'success' })

  effect(() => {
    nameField.ref.setInput('value', registration.fullName().value())
    nameField.ref.setInput('errorMessage', errorOf(registration.fullName))
    emailField.ref.setInput('value', registration.email().value())
    emailField.ref.setInput('errorMessage', errorOf(registration.email))
    deptField.ref.setInput('value', registration.department().value())
    termsField.ref.setInput('checked', registration.accepted().value())
    const terms = errorOf(registration.accepted)
    termsError.host.hidden = !terms
    termsError.ref.setInput('title', terms)
    savedAlert.host.hidden = !saved()
    savedAlert.ref.setInput('title', saved())
  }, { injector: app.injector })

  nameField.ref.instance.valueChange.subscribe(value => registration.fullName().value.set(value))
  emailField.ref.instance.valueChange.subscribe(value => registration.email().value.set(value))
  deptField.ref.instance.selectionChange.subscribe(({ value }) => registration.department().value.set(value))
  termsField.ref.instance.checkedChange.subscribe(value => registration.accepted().value.set(value))

  const actions = document.createElement('div')
  actions.style.display = 'flex'
  actions.style.gap = '0.75rem'
  const submitBtn = mount(
    UmButton,
    { type: 'submit', color: 'primary' },
    label(uk ? 'Надіслати' : 'Submit'),
  )
  const resetBtn = mount(
    UmButton,
    { type: 'button', variant: 'bordered' },
    label(uk ? 'Скинути' : 'Reset'),
  )
  resetBtn.host.addEventListener('click', () => {
    registration().reset(empty)
    saved.set('')
  })
  actions.append(submitBtn.host, resetBtn.host)

  form.addEventListener('submit', (event) => {
    event.preventDefault()
    saved.set('')
    void submit(registration, async (field) => {
      const { fullName, email, department } = field().value()
      saved.set(`${uk ? 'Збережено' : 'Saved'}: ${fullName} (${email}, ${department})`)
    })
  })

  form.append(nameField.host, emailField.host, deptField.host, termsField.host, termsError.host, savedAlert.host, actions)
  container.append(form)

  return () => {
    for (const ref of refs) ref.destroy()
    app.destroy()
  }
}
