import '@angular/compiler'
import { createComponent, provideZonelessChangeDetection, type ComponentRef, type Type } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { UmAlert } from '@umstack/angular/alert'
import { UmButton } from '@umstack/angular/button'
import { UmCheckbox } from '@umstack/angular/checkbox'
import { UmInput } from '@umstack/angular/input'
import { UmSelect } from '@umstack/angular/select'
import { UmSwitch } from '@umstack/angular/switch'
import { getCompareScreenCopy, trackLabelFor } from './compare-screen-data'
import type { Locale } from './i18n'

export async function mountCompareAngular(container: HTMLElement, locale: Locale): Promise<() => void> {
  const copy = getCompareScreenCopy(locale)
  const app = await createApplication({
    providers: [provideZonelessChangeDetection()],
  })

  const refs: ComponentRef<unknown>[] = []
  let alertRef: ComponentRef<UmAlert> | null = null

  function make<T>(
    component: Type<T>,
    props: Record<string, unknown>,
    projectableNodes?: Node[][],
  ) {
    const host = document.createElement('div')
    const ref = createComponent(component, {
      environmentInjector: app.injector,
      hostElement: host,
      projectableNodes,
    })
    for (const [key, value] of Object.entries(props)) {
      ref.setInput(key, value)
    }
    app.attachView(ref.hostView)
    refs.push(ref)
    return { ref, host }
  }

  let student = ''
  let track = 'web'
  let reminders = true
  let terms = false

  const form = document.createElement('form')
  form.className = 'compare-screen__form'
  form.noValidate = true

  const heading = document.createElement('h3')
  heading.className = 'compare-screen__heading'
  heading.textContent = copy.heading

  const input = make(UmInput, {
    variant: 'bordered',
    name: 'student',
    label: copy.studentLabel,
    placeholder: copy.studentPlaceholder,
    value: student,
    required: true,
  })
  input.ref.instance.valueChange.subscribe((next) => {
    student = next
    if (next.trim()) input.ref.setInput('errorMessage', undefined)
    app.tick()
  })

  const select = make(UmSelect, {
    variant: 'bordered',
    name: 'track',
    label: copy.trackLabel,
    value: track,
    defaultValue: 'web',
    options: copy.tracks,
  })
  select.ref.instance.selectionChange.subscribe((detail) => {
    track = detail.value
  })

  const reminderSwitch = make(
    UmSwitch,
    { name: 'reminders', checked: reminders, defaultChecked: true },
    [[], [], [], [document.createTextNode(copy.remindersLabel)]],
  )
  reminderSwitch.ref.instance.checked.subscribe((next) => {
    reminders = next
  })

  const termsCheckbox = make(
    UmCheckbox,
    { name: 'terms', checked: terms, required: true },
    [[], [document.createTextNode(copy.termsLabel)]],
  )
  termsCheckbox.ref.instance.valueChange.subscribe((next) => {
    terms = next
  })

  const submitBtn = make(
    UmButton,
    { type: 'submit', color: 'primary' },
    [[], [document.createTextNode(copy.submitLabel)]], // The first place is for a spinner.
  )
  const resetBtn = make(
    UmButton,
    { type: 'reset', variant: 'bordered' },
    [[], [document.createTextNode(copy.resetLabel)]],
  )

  const actions = document.createElement('div')
  actions.className = 'compare-screen__actions'
  actions.append(submitBtn.host, resetBtn.host)

  const alertHost = document.createElement('div')
  alertHost.className = 'compare-screen__feedback'

  function clearAlert() {
    if (alertRef) {
      alertRef.destroy()
      alertRef = null
    }
    alertHost.replaceChildren()
  }

  function showAlert(color: 'success' | 'danger', title: string, message: string) {
    clearAlert()
    const host = document.createElement('div')
    const ref = createComponent(UmAlert, {
      environmentInjector: app.injector,
      hostElement: host,
      projectableNodes: [[document.createTextNode(message)]],
    })
    ref.setInput('color', color)
    ref.setInput('title', title)
    app.attachView(ref.hostView)
    alertRef = ref
    alertHost.append(host)
    app.tick()
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault()
    const trimmed = student.trim()
    input.ref.setInput('errorMessage', trimmed ? undefined : copy.studentError)
    if (!trimmed || !terms) {
      showAlert('danger', copy.errorTitle, !trimmed ? copy.studentError : copy.termsError)
      return
    }
    showAlert('success', copy.savedTitle, copy.savedBody(trimmed, trackLabelFor(copy.tracks, track), reminders))
  })

  form.addEventListener('reset', () => {
    student = ''
    track = 'web'
    reminders = true
    terms = false
    input.ref.setInput('value', '')
    input.ref.setInput('errorMessage', undefined)
    select.ref.setInput('value', 'web')
    reminderSwitch.ref.setInput('checked', true)
    termsCheckbox.ref.setInput('checked', false)
    clearAlert()
    app.tick()
  })

  form.append(heading, input.host, select.host, reminderSwitch.host, termsCheckbox.host, actions, alertHost)
  container.replaceChildren(form)
  app.tick()

  return () => {
    clearAlert()
    refs.reverse().forEach(ref => ref.destroy())
    app.destroy()
    container.replaceChildren()
  }
}
