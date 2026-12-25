import { createRoot, on, type Handle } from '@remix-run/component'
import { Alert } from '@umstack/remix/alert'
import { Button } from '@umstack/remix/button'
import { Checkbox } from '@umstack/remix/checkbox'
import { Input } from '@umstack/remix/input'
import { Select } from '@umstack/remix/select'
import { Switch } from '@umstack/remix/switch'
import { getCompareScreenCopy, trackLabelFor } from './compare-screen-data'
import type { Locale } from './i18n'

function createRemixCompareScreen(locale: Locale) {
  return function RemixCompareScreen(handle: Handle) {
    const copy = getCompareScreenCopy(locale)
    let student = ''
    let track = 'web'
    let reminders = true
    let terms = false
    let studentError = ''
    let statusKind: 'idle' | 'error' | 'saved' = 'idle'
    let statusMessage = ''

    return () => (
      <form
        class="compare-screen__form"
        novalidate
        mix={[
          on('submit', (event) => {
            event.preventDefault()
            const trimmed = student.trim()
            studentError = trimmed ? '' : copy.studentError
            if (!trimmed || !terms) {
              statusKind = 'error'
              statusMessage = !trimmed ? copy.studentError : copy.termsError
            } else {
              statusKind = 'saved'
              statusMessage = copy.savedBody(trimmed, trackLabelFor(copy.tracks, track), reminders)
            }
            void handle.update()
          }),
          on('reset', () => {
            student = ''
            track = 'web'
            reminders = true
            terms = false
            studentError = ''
            statusKind = 'idle'
            statusMessage = ''
            void handle.update()
          }),
        ]}
      >
        <h3 class="compare-screen__heading">{copy.heading}</h3>
        <Input
          setup={{ variant: 'bordered' }}
          name="student"
          label={copy.studentLabel}
          placeholder={copy.studentPlaceholder}
          value={student}
          errorMessage={studentError || undefined}
          required
          onValueChange={(next) => {
            student = next
            if (studentError && next.trim()) studentError = ''
            void handle.update()
          }}
        />
        <Select
          setup={{ variant: 'bordered' }}
          name="track"
          label={copy.trackLabel}
          value={track}
          options={copy.tracks}
          onSelectionChange={(next) => {
            track = next
            void handle.update()
          }}
        />
        <Switch
          name="reminders"
          checked={reminders}
          onValueChange={(next) => {
            reminders = next
            void handle.update()
          }}
        >
          {copy.remindersLabel}
        </Switch>
        <Checkbox
          name="terms"
          checked={terms}
          required
          onValueChange={(next) => {
            terms = next
            void handle.update()
          }}
        >
          {copy.termsLabel}
        </Checkbox>
        <div class="compare-screen__actions">
          <Button setup={{ type: 'submit', color: 'primary' }}>{copy.submitLabel}</Button>
          <Button setup={{ type: 'reset', variant: 'bordered' }}>{copy.resetLabel}</Button>
        </div>
        {statusKind === 'saved' && (
          <Alert setup={{ color: 'success' }} title={copy.savedTitle}>
            {statusMessage}
          </Alert>
        )}
        {statusKind === 'error' && (
          <Alert setup={{ color: 'danger' }} title={copy.errorTitle}>
            {statusMessage}
          </Alert>
        )}
      </form>
    )
  }
}

export function mountCompareRemix(container: HTMLElement, locale: Locale): () => void {
  const Screen = createRemixCompareScreen(locale)
  const root = createRoot(container)
  root.render(<Screen />)
  return () => root.dispose()
}
