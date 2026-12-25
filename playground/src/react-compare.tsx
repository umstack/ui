/** @jsxImportSource react */
import { useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { Alert } from '@umstack/react/alert'
import { Button } from '@umstack/react/button'
import { Checkbox } from '@umstack/react/checkbox'
import { Input } from '@umstack/react/input'
import { Select } from '@umstack/react/select'
import { Switch } from '@umstack/react/switch'
import { getCompareScreenCopy, trackLabelFor } from './compare-screen-data'
import type { Locale } from './i18n'

function ReactCompareScreen({ locale }: { locale: Locale }) {
  const copy = getCompareScreenCopy(locale)
  const [student, setStudent] = useState('')
  const [track, setTrack] = useState('web')
  const [reminders, setReminders] = useState(true)
  const [terms, setTerms] = useState(false)
  const [studentError, setStudentError] = useState('')
  const [status, setStatus] = useState<{ kind: 'idle' | 'error' | 'saved'; text: string }>({
    kind: 'idle',
    text: '',
  })

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = student.trim()
    setStudentError(trimmed ? '' : copy.studentError)
    if (!trimmed || !terms) {
      setStatus({ kind: 'error', text: !trimmed ? copy.studentError : copy.termsError })
      return
    }
    setStatus({
      kind: 'saved',
      text: copy.savedBody(trimmed, trackLabelFor(copy.tracks, track), reminders),
    })
  }

  function handleReset() {
    setStudent('')
    setTrack('web')
    setReminders(true)
    setTerms(false)
    setStudentError('')
    setStatus({ kind: 'idle', text: '' })
  }

  return (
    <form className="compare-screen__form" noValidate onSubmit={handleSubmit} onReset={handleReset}>
      <h3 className="compare-screen__heading">{copy.heading}</h3>
      <Input
        variant="bordered"
        name="student"
        label={copy.studentLabel}
        placeholder={copy.studentPlaceholder}
        value={student}
        errorMessage={studentError || undefined}
        required
        onChange={(event) => {
          const next = event.target.value
          setStudent(next)
          if (studentError && next.trim()) setStudentError('')
        }}
      />
      <Select
        variant="bordered"
        name="track"
        label={copy.trackLabel}
        value={track}
        options={copy.tracks}
        onSelectionChange={(next) => setTrack(next)}
      />
      <Switch
        name="reminders"
        checked={reminders}
        onChange={(event) => setReminders(event.target.checked)}
      >
        {copy.remindersLabel}
      </Switch>
      <Checkbox name="terms" checked={terms} required onValueChange={setTerms}>
        {copy.termsLabel}
      </Checkbox>
      <div className="compare-screen__actions">
        <Button type="submit" color="primary">{copy.submitLabel}</Button>
        <Button type="reset" variant="bordered">{copy.resetLabel}</Button>
      </div>
      {status.kind === 'saved' && (
        <Alert color="success" title={copy.savedTitle}>{status.text}</Alert>
      )}
      {status.kind === 'error' && (
        <Alert color="danger" title={copy.errorTitle}>{status.text}</Alert>
      )}
    </form>
  )
}

export function mountCompareReact(container: HTMLElement, locale: Locale): () => void {
  const root = createRoot(container)
  root.render(<ReactCompareScreen locale={locale} />)
  return () => root.unmount()
}
