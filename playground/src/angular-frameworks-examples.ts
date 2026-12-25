import '@angular/compiler'
import { createComponent, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import type { SelectOption } from '@umstack/core'
import { UmAlert } from '@umstack/angular/alert'
import { UmButton } from '@umstack/angular/button'
import { UmCheckbox } from '@umstack/angular/checkbox'
import { UmInput } from '@umstack/angular/input'
import { UmSelect } from '@umstack/angular/select'
import { keepWebElementsOut } from './angular-renderer'
import { getLocale } from './i18n'

export async function mountAngularSignalFormsDemo(container: HTMLElement): Promise<() => void> {
  const uk = getLocale() === 'uk'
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

  const fullName = signal('')
  const email = signal('')
  const department = signal('cs')
  const accepted = signal(false)
  const touched = signal(false)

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
    value: fullName(),
    required: true,
  })
  const emailField = mount(UmInput, {
    name: 'ngSignalEmail',
    type: 'email',
    label: 'Email',
    placeholder: 'olena@example.ua',
    value: email(),
    required: true,
  })
  const deptField = mount(UmSelect, {
    name: 'ngSignalDept',
    label: uk ? 'Кафедра' : 'Department',
    options: departments,
    value: department(),
  })
  const termsField = mount(
    UmCheckbox,
    { name: 'ngSignalTerms', checked: accepted(), required: true },
    [[document.createTextNode(uk ? 'Погоджуюсь із політикою реєстрації' : 'I accept the registration policy')]],
  )

  const statusHost = document.createElement('div')
  let activeAlert: { destroy(): void } | undefined

  const syncErrors = () => {
    const isTouched = touched()
    const nameErr = isTouched && fullName().trim().length < 2
      ? (uk ? 'Введіть щонайменше 2 символи.' : 'Enter at least 2 characters.')
      : undefined
    const emailErr = isTouched && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email().trim())
      ? (uk ? 'Введіть коректний email.' : 'Enter a valid email address.')
      : undefined
    nameField.ref.setInput('value', fullName())
    nameField.ref.setInput('errorMessage', nameErr)
    emailField.ref.setInput('value', email())
    emailField.ref.setInput('errorMessage', emailErr)
    deptField.ref.setInput('value', department())
    termsField.ref.setInput('checked', accepted())
    return {
      nameErr,
      emailErr,
      termsErr: isTouched && !accepted()
        ? (uk ? 'Прийміть політику реєстрації.' : 'Accept the registration policy to continue.')
        : undefined,
    }
  }

  const showAlert = (color: 'success' | 'danger', title: string) => {
    activeAlert?.destroy()
    statusHost.replaceChildren()
    const alert = mount(UmAlert, { color, title })
    activeAlert = alert.ref
    statusHost.append(alert.host)
  }

  nameField.ref.instance.valueChange.subscribe((value: string) => {
    fullName.set(value)
    if (touched()) syncErrors()
  })
  emailField.ref.instance.valueChange.subscribe((value: string) => {
    email.set(value)
    if (touched()) syncErrors()
  })
  deptField.ref.instance.selectionChange.subscribe((detail: { value: string }) => {
    department.set(detail.value)
  })
  termsField.ref.instance.checkedChange.subscribe((value: boolean) => {
    accepted.set(value)
    if (touched()) syncErrors()
  })

  const actions = document.createElement('div')
  actions.style.display = 'flex'
  actions.style.gap = '0.75rem'
  const submitBtn = mount(
    UmButton,
    { type: 'submit', color: 'primary' },
    [[document.createTextNode(uk ? 'Надіслати (Angular 22)' : 'Submit (Angular 22)')]],
  )
  const resetBtn = mount(
    UmButton,
    { type: 'button', variant: 'bordered' },
    [[document.createTextNode(uk ? 'Скинути' : 'Reset')]],
  )
  resetBtn.host.addEventListener('click', () => {
    fullName.set('')
    email.set('')
    department.set('cs')
    accepted.set(false)
    touched.set(false)
    activeAlert?.destroy()
    activeAlert = undefined
    statusHost.replaceChildren()
    syncErrors()
  })
  actions.append(submitBtn.host, resetBtn.host)

  form.addEventListener('submit', (event) => {
    event.preventDefault()
    touched.set(true)
    const { nameErr, emailErr, termsErr } = syncErrors()
    if (nameErr || emailErr || termsErr) {
      showAlert('danger', termsErr ?? nameErr ?? emailErr ?? '')
      return
    }
    showAlert(
      'success',
      uk
        ? `Збережено через Angular 22 signals: ${fullName().trim()} (${email().trim()}, ${department()})`
        : `Saved via Angular 22 signals: ${fullName().trim()} (${email().trim()}, ${department()})`,
    )
  })

  form.append(nameField.host, emailField.host, deptField.host, termsField.host, statusHost, actions)
  container.append(form)

  return () => {
    for (const ref of refs) ref.destroy()
    app.destroy()
  }
}
