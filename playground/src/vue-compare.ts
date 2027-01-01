import { createApp, h, ref } from 'vue'
import { Alert } from '@umstack/vue/alert'
import { Button } from '@umstack/vue/button'
import { Checkbox } from '@umstack/vue/checkbox'
import { Input } from '@umstack/vue/input'
import { Select } from '@umstack/vue/select'
import { Switch } from '@umstack/vue/switch'
import { getCompareScreenCopy, trackLabelFor } from './compare-screen-data'
import type { Locale } from './i18n'

export function mountCompareVue(container: HTMLElement, locale: Locale): () => void {
  const copy = getCompareScreenCopy(locale)
  const student = ref('')
  const track = ref('web')
  const reminders = ref(true)
  const terms = ref(false)
  const studentError = ref('')
  const statusKind = ref<'idle' | 'error' | 'saved'>('idle')
  const statusText = ref('')

  const app = createApp({
    render() {
      return h(
        'form',
        {
          class: 'compare-screen__form',
          novalidate: true,
          onSubmit(event: Event) {
            event.preventDefault()
            const trimmed = student.value.trim()
            studentError.value = trimmed ? '' : copy.studentError
            if (!trimmed || !terms.value) {
              statusKind.value = 'error'
              statusText.value = !trimmed ? copy.studentError : copy.termsError
              return
            }
            statusKind.value = 'saved'
            statusText.value = copy.savedBody(
              trimmed,
              trackLabelFor(copy.tracks, track.value),
              reminders.value,
            )
          },
          onReset() {
            student.value = ''
            track.value = 'web'
            reminders.value = true
            terms.value = false
            studentError.value = ''
            statusKind.value = 'idle'
            statusText.value = ''
          },
        },
        [
          h('h3', { class: 'compare-screen__heading' }, copy.heading),
          h(Input, {
            variant: 'bordered',
            name: 'student',
            label: copy.studentLabel,
            placeholder: copy.studentPlaceholder,
            modelValue: student.value,
            errorMessage: studentError.value || undefined,
            required: true,
            'onUpdate:modelValue': (next: string | undefined) => {
              student.value = next ?? ''
              if (studentError.value && student.value.trim()) studentError.value = ''
            },
          }),
          h(Select, {
            variant: 'bordered',
            name: 'track',
            label: copy.trackLabel,
            value: track.value,
            // Reset returns the field to its default value.
            defaultValue: 'web',
            options: copy.tracks,
            'onUpdate:value': (next: string | undefined) => {
              track.value = next ?? 'web'
            },
          }),
          h(
            Switch,
            {
              name: 'reminders',
              modelValue: reminders.value,
              defaultChecked: true,
              'onUpdate:modelValue': (next: boolean) => {
                reminders.value = next
              },
            },
            () => copy.remindersLabel,
          ),
          h(
            Checkbox,
            {
              name: 'terms',
              modelValue: terms.value,
              required: true,
              'onUpdate:modelValue': (next: boolean) => {
                terms.value = next
              },
            },
            () => copy.termsLabel,
          ),
          h('div', { class: 'compare-screen__actions' }, [
            h(Button, { type: 'submit', color: 'primary' }, () => copy.submitLabel),
            h(Button, { type: 'reset', variant: 'bordered' }, () => copy.resetLabel),
          ]),
          statusKind.value === 'saved'
            ? h(Alert, { color: 'success', title: copy.savedTitle }, () => statusText.value)
            : null,
          statusKind.value === 'error'
            ? h(Alert, { color: 'danger', title: copy.errorTitle }, () => statusText.value)
            : null,
        ],
      )
    },
  })

  app.mount(container)
  return () => app.unmount()
}
