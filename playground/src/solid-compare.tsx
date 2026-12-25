/** @jsxImportSource @solidjs/web */
import { createSignal, Show } from 'solid-js'
import { render } from '@solidjs/web'
import { Alert } from '@umstack/solid/alert'
import { Button } from '@umstack/solid/button'
import { Checkbox } from '@umstack/solid/checkbox'
import { Input } from '@umstack/solid/input'
import { Select } from '@umstack/solid/select'
import { Switch } from '@umstack/solid/switch'
import { getCompareScreenCopy, trackLabelFor } from './compare-screen-data'
import type { Locale } from './i18n'

function SolidCompareScreen(props: { locale: Locale }) {
  const copy = getCompareScreenCopy(props.locale)
  const [student, setStudent] = createSignal('')
  const [track, setTrack] = createSignal('web')
  const [reminders, setReminders] = createSignal(true)
  const [terms, setTerms] = createSignal(false)
  const [studentError, setStudentError] = createSignal('')
  const [statusKind, setStatusKind] = createSignal<'idle' | 'error' | 'saved'>('idle')
  const [statusText, setStatusText] = createSignal('')

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault()
    const trimmed = student().trim()
    setStudentError(trimmed ? '' : copy.studentError)
    if (!trimmed || !terms()) {
      setStatusKind('error')
      setStatusText(!trimmed ? copy.studentError : copy.termsError)
      return
    }
    setStatusKind('saved')
    setStatusText(copy.savedBody(trimmed, trackLabelFor(copy.tracks, track()), reminders()))
  }

  function handleReset() {
    setStudent('')
    setTrack('web')
    setReminders(true)
    setTerms(false)
    setStudentError('')
    setStatusKind('idle')
    setStatusText('')
  }

  return (
    <form class="compare-screen__form" novalidate onSubmit={handleSubmit} onReset={handleReset}>
      <h3 class="compare-screen__heading">{copy.heading}</h3>
      <Input
        variant="bordered"
        name="student"
        label={copy.studentLabel}
        placeholder={copy.studentPlaceholder}
        value={student()}
        errorMessage={studentError() || undefined}
        required
        onValueChange={(next) => {
          setStudent(next)
          if (studentError() && next.trim()) setStudentError('')
        }}
      />
      <Select
        variant="bordered"
        name="track"
        label={copy.trackLabel}
        value={track()}
        options={copy.tracks}
        onSelectionChange={(next) => setTrack(next)}
      />
      <Switch
        name="reminders"
        checked={reminders()}
        onChange={(event) => setReminders((event.currentTarget as HTMLInputElement).checked)}
      >
        {copy.remindersLabel}
      </Switch>
      <Checkbox name="terms" checked={terms()} required onValueChange={setTerms}>
        {copy.termsLabel}
      </Checkbox>
      <div class="compare-screen__actions">
        <Button type="submit" color="primary">{copy.submitLabel}</Button>
        <Button type="reset" variant="bordered">{copy.resetLabel}</Button>
      </div>
      <Show when={statusKind() === 'saved'}>
        <Alert color="success" title={copy.savedTitle}>{statusText()}</Alert>
      </Show>
      <Show when={statusKind() === 'error'}>
        <Alert color="danger" title={copy.errorTitle}>{statusText()}</Alert>
      </Show>
    </form>
  )
}

export function mountCompareSolid(container: HTMLElement, locale: Locale): () => void {
  return render(() => <SolidCompareScreen locale={locale} />, container)
}
