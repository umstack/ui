import type { FrameworkId } from './framework-preference'

/**
 * The enrollment form as a short, complete program for each framework. The page shows this text next to the live form.
 * `tests/frameworks-compare.test.mjs` builds and runs every program, so the code that readers copy works.
 *
 * Reset differs between the packages. Select returns to `defaultValue`; in Svelte and Angular, Switch and Checkbox
 * return to `defaultChecked` too. The other values belong to the form, which clears them itself.
 */
export const COMPARE_CODE: Readonly<Record<FrameworkId, { readonly language: string; readonly code: string }>> = {
  web: {
    language: 'html',
    code: `<form id="enroll">
  <um-input name="student" label="Student name" required></um-input>
  <um-select name="track" label="Study track" value="web"
    options='[{"value":"web","label":"Web engineering"},{"value":"data","label":"Data analysis"}]'></um-select>
  <um-switch name="reminders" checked>Send weekly deadline reminders</um-switch>
  <um-checkbox name="terms" required>I agree to the course terms</um-checkbox>
  <um-button type="submit" color="primary">Enroll</um-button>
  <um-button type="reset" variant="bordered">Reset</um-button>
  <div id="result"></div>
</form>

<script type="module">
  import '@umstack/web'
  import '@umstack/core/css'

  const form = document.querySelector('#enroll')
  const result = document.querySelector('#result')

  form.addEventListener('submit', event => {
    event.preventDefault()
    const saved = document.createElement('um-alert')
    saved.setAttribute('color', 'success')
    saved.setAttribute('title', 'Enrollment saved')
    saved.textContent = new FormData(form).get('student')
    result.replaceChildren(saved)
  })
  form.addEventListener('reset', () => result.replaceChildren())
</script>`,
  },
  remix: {
    language: 'tsx',
    code: `import { on, type Handle } from '@remix-run/component'
import { Alert, Button, Checkbox, Input, Select, Switch } from '@umstack/remix'
import '@umstack/core/css'

const tracks = [
  { value: 'web', label: 'Web engineering' },
  { value: 'data', label: 'Data analysis' },
]
const empty = { student: '', track: 'web', reminders: true, terms: false }

export function EnrollmentScreen(handle: Handle) {
  let values = empty
  let saved = ''

  function change(next: Partial<typeof empty>) {
    values = { ...values, ...next }
    void handle.update()
  }

  return () => (
    <form
      mix={[
        on('submit', event => {
          event.preventDefault()
          saved = values.student
          void handle.update()
        }),
        on('reset', () => {
          saved = ''
          change(empty)
        }),
      ]}
    >
      <Input name="student" label="Student name" required
        value={values.student} onValueChange={student => change({ student })} />
      <Select name="track" label="Study track" options={tracks}
        value={values.track} onSelectionChange={track => change({ track })} />
      <Switch name="reminders" checked={values.reminders} onValueChange={reminders => change({ reminders })}>
        Send weekly deadline reminders
      </Switch>
      <Checkbox name="terms" required checked={values.terms} onValueChange={terms => change({ terms })}>
        I agree to the course terms
      </Checkbox>
      <Button setup={{ type: 'submit', color: 'primary' }}>Enroll</Button>
      <Button setup={{ type: 'reset', variant: 'bordered' }}>Reset</Button>
      {saved && <Alert setup={{ color: 'success' }} title="Enrollment saved">{saved}</Alert>}
    </form>
  )
}`,
  },
  react: {
    language: 'tsx',
    code: `import { useState, type FormEvent } from 'react'
import { Alert, Button, Checkbox, Input, Select, Switch } from '@umstack/react'
import '@umstack/core/css'

const tracks = [
  { value: 'web', label: 'Web engineering' },
  { value: 'data', label: 'Data analysis' },
]

export function EnrollmentScreen() {
  const [student, setStudent] = useState('')
  const [track, setTrack] = useState('web')
  const [reminders, setReminders] = useState(true)
  const [terms, setTerms] = useState(false)
  const [saved, setSaved] = useState('')

  function submit(event: FormEvent) {
    event.preventDefault()
    setSaved(student)
  }

  function reset() {
    setStudent('')
    setTrack('web')
    setReminders(true)
    setTerms(false)
    setSaved('')
  }

  return (
    <form onSubmit={submit} onReset={reset}>
      <Input name="student" label="Student name" required
        value={student} onChange={event => setStudent(event.target.value)} />
      <Select name="track" label="Study track" options={tracks} value={track} onSelectionChange={setTrack} />
      <Switch name="reminders" checked={reminders} onChange={event => setReminders(event.target.checked)}>
        Send weekly deadline reminders
      </Switch>
      <Checkbox name="terms" required checked={terms} onValueChange={setTerms}>
        I agree to the course terms
      </Checkbox>
      <Button type="submit" color="primary">Enroll</Button>
      <Button type="reset" variant="bordered">Reset</Button>
      {saved && <Alert color="success" title="Enrollment saved">{saved}</Alert>}
    </form>
  )
}`,
  },
  vue: {
    language: 'vue',
    code: `<script setup lang="ts">
import { ref } from 'vue'
import { Alert, Button, Checkbox, Input, Select, Switch } from '@umstack/vue'
import '@umstack/core/css'

const tracks = [
  { value: 'web', label: 'Web engineering' },
  { value: 'data', label: 'Data analysis' },
]
const student = ref('')
const track = ref('web')
const reminders = ref(true)
const terms = ref(false)
const saved = ref('')

function reset() {
  student.value = ''
  reminders.value = true
  terms.value = false
  saved.value = ''
}
</script>

<template>
  <form @submit.prevent="saved = student" @reset="reset">
    <Input v-model="student" name="student" label="Student name" required />
    <Select v-model:value="track" default-value="web" name="track" label="Study track" :options="tracks" />
    <Switch v-model="reminders" name="reminders">Send weekly deadline reminders</Switch>
    <Checkbox v-model="terms" name="terms" required>I agree to the course terms</Checkbox>
    <Button type="submit" color="primary">Enroll</Button>
    <Button type="reset" variant="bordered">Reset</Button>
    <Alert v-if="saved" color="success" title="Enrollment saved">{{ saved }}</Alert>
  </form>
</template>`,
  },
  svelte: {
    language: 'svelte',
    code: `<script lang="ts">
  import { Alert, Button, Checkbox, Input, Select, Switch } from '@umstack/svelte'
  import '@umstack/core/css'

  const tracks = [
    { value: 'web', label: 'Web engineering' },
    { value: 'data', label: 'Data analysis' },
  ]
  let student = $state('')
  let track = $state('web')
  let reminders = $state(true)
  let terms = $state(false)
  let saved = $state('')

  function submit(event: SubmitEvent) {
    event.preventDefault()
    saved = student
  }
</script>

<form onsubmit={submit} onreset={() => (saved = '')}>
  <Input name="student" label="Student name" bind:value={student} required />
  <Select name="track" label="Study track" bind:value={track} defaultValue="web" options={tracks} />
  <Switch name="reminders" bind:checked={reminders} defaultChecked>Send weekly deadline reminders</Switch>
  <Checkbox name="terms" bind:checked={terms} required>I agree to the course terms</Checkbox>
  <Button type="submit" color="primary">Enroll</Button>
  <Button type="reset" variant="bordered">Reset</Button>
  {#if saved}
    <Alert color="success" title="Enrollment saved">{saved}</Alert>
  {/if}
</form>`,
  },
  solid: {
    language: 'tsx',
    code: `import { createSignal, Show } from 'solid-js'
import { Alert, Button, Checkbox, Input, Select, Switch } from '@umstack/solid'
import '@umstack/core/css'

const tracks = [
  { value: 'web', label: 'Web engineering' },
  { value: 'data', label: 'Data analysis' },
]

export function EnrollmentScreen() {
  const [student, setStudent] = createSignal('')
  const [track, setTrack] = createSignal('web')
  const [reminders, setReminders] = createSignal(true)
  const [terms, setTerms] = createSignal(false)
  const [saved, setSaved] = createSignal('')

  function submit(event: SubmitEvent) {
    event.preventDefault()
    setSaved(student())
  }

  function reset() {
    setStudent('')
    setTrack('web')
    setReminders(true)
    setTerms(false)
    setSaved('')
  }

  return (
    <form onSubmit={submit} onReset={reset}>
      <Input name="student" label="Student name" required value={student()} onValueChange={setStudent} />
      <Select name="track" label="Study track" options={tracks} value={track()} onSelectionChange={setTrack} />
      <Switch name="reminders" checked={reminders()} onChange={event => setReminders(event.currentTarget.checked)}>
        Send weekly deadline reminders
      </Switch>
      <Checkbox name="terms" required checked={terms()} onValueChange={setTerms}>
        I agree to the course terms
      </Checkbox>
      <Button type="submit" color="primary">Enroll</Button>
      <Button type="reset" variant="bordered">Reset</Button>
      <Show when={saved()}>
        <Alert color="success" title="Enrollment saved">{saved()}</Alert>
      </Show>
    </form>
  )
}`,
  },
  angular: {
    language: 'ts',
    code: `import { Component, signal } from '@angular/core'
import { UmAlert, UmButton, UmCheckbox, UmInput, UmSelect, UmSwitch } from '@umstack/angular'
import '@umstack/core/css'

@Component({
  selector: 'app-enrollment-screen',
  imports: [UmAlert, UmButton, UmCheckbox, UmInput, UmSelect, UmSwitch],
  template: \`
    <form (submit)="$event.preventDefault(); saved.set(student())" (reset)="reset()">
      <um-inp name="student" label="Student name" [required]="true" [(value)]="student" />
      <um-select name="track" label="Study track" [options]="tracks" [(value)]="track" defaultValue="web" />
      <um-switch name="reminders" [(checked)]="reminders" [defaultChecked]="true">Send weekly deadline reminders</um-switch>
      <um-checkbox name="terms" [required]="true" [(checked)]="terms">I agree to the course terms</um-checkbox>
      <um-btn type="submit" color="primary">Enroll</um-btn>
      <um-btn type="reset" variant="bordered">Reset</um-btn>
      @if (saved()) {
        <um-alert color="success" title="Enrollment saved">{{ saved() }}</um-alert>
      }
    </form>
  \`,
})
export class EnrollmentScreen {
  readonly tracks = [
    { value: 'web', label: 'Web engineering' },
    { value: 'data', label: 'Data analysis' },
  ]
  readonly student = signal('')
  readonly track = signal('web')
  readonly reminders = signal(true)
  readonly terms = signal(false)
  readonly saved = signal('')

  reset() {
    this.student.set('')
    this.saved.set('')
  }
}`,
  },
}
