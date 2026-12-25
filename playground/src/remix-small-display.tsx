import { createRoot, on, type Handle } from '@remix-run/component'
import {
  CountUp,
  Countdown,
  ErrorPage,
  Meter,
  ReactionBar,
  RelativeTime,
  ResultPage,
  SettingsList,
  StatusDot,
  Watermark,
} from '@umstack/remix'
import {
  availableReactionOptions,
  fixedRelativeTargets,
  sampleReactions,
  sampleSettingsItems,
} from './small-display-example-data'

export type SmallDisplayDemoKind =
  | 'relative-time'
  | 'countdown'
  | 'count-up'
  | 'meter'
  | 'status-dot'
  | 'reaction-bar'
  | 'result-page'
  | 'error-page'
  | 'settings-list'
  | 'watermark'

function RemixSmallDisplayApp(handle: Handle<{ kind: SmallDisplayDemoKind }>) {
  const targets = fixedRelativeTargets()
  let countTarget = 12840
  let storage = 78
  let summary = 'Default settings active'

  return () => {
    const { kind } = handle.props
    switch (kind) {
      case 'relative-time':
        return (
          <div style="display:flex;flex-wrap:wrap;gap:1rem;align-items:center">
            <RelativeTime value={targets.fiveMinutesAgo} locale="en" />
            <RelativeTime value={targets.fiveMinutesAgo} locale="uk" numeric="always" />
            <RelativeTime value={targets.inThreeDays} locale="en" />
          </div>
        )
      case 'countdown':
        return <Countdown target={targets.deadlineSoon} variant="cards" locale="en" />
      case 'count-up':
        return (
          <div style="display:flex;flex-wrap:wrap;gap:0.75rem;align-items:center">
            <strong style="font-size:1.5rem">
              <CountUp value={countTarget} locale="en-US" prefix="$" />
            </strong>
            <button
              type="button"
              mix={[on('click', () => { countTarget = countTarget === 12840 ? 24500 : 12840; handle.update() })]}
            >
              Change target
            </button>
          </div>
        )
      case 'meter':
        return (
          <div style="display:grid;gap:0.75rem;inline-size:100%">
            <Meter
              label="Course storage"
              value={storage}
              min={0}
              max={100}
              low={60}
              high={85}
              optimum={20}
              valueLabel={`${storage} GB / 100 GB`}
            />
            <button
              type="button"
              style="justify-self:start"
              mix={[on('click', () => { storage = storage === 78 ? 92 : storage === 92 ? 36 : 78; handle.update() })]}
            >
              Cycle usage
            </button>
          </div>
        )
      case 'status-dot':
        return (
          <div style="display:flex;flex-wrap:wrap;gap:1rem;align-items:center">
            <StatusDot status="online" label="Online" pulse />
            <StatusDot status="busy" label="In class" />
            <StatusDot status="away" label="Away" />
            <StatusDot status="offline" label="Offline" />
          </div>
        )
      case 'reaction-bar':
        return (
          <ReactionBar
            defaultReactions={sampleReactions}
            availableReactions={availableReactionOptions}
          />
        )
      case 'result-page':
        return (
          <ResultPage
            status="success"
            variant="card"
            size="compact"
            title="Grades published"
            description="Students can now view their final scores."
            actions={<button type="button">View gradebook</button>}
          />
        )
      case 'error-page':
        return (
          <ErrorPage
            code="404"
            variant="card"
            size="compact"
            referenceId="REQ-2026-404"
            actions={<button type="button">Back to courses</button>}
          />
        )
      case 'settings-list':
        return (
          <div style="display:grid;gap:0.5rem;inline-size:100%">
            <SettingsList
              title="Notifications"
              items={sampleSettingsItems}
              onItemChange={(id, checked) => {
                summary = `${id}: ${checked ? 'on' : 'off'}`
                handle.update()
              }}
            />
            <output aria-live="polite" style="font-size:0.875rem">{summary}</output>
          </div>
        )
      case 'watermark':
        return (
          <Watermark text={['CONFIDENTIAL', 'olena@umstack.edu']} opacity={0.18}>
            <div style="padding:1.5rem;border:1px solid var(--um-divider);border-radius:var(--um-radius-medium)">
              <p style="margin:0">Internal exam draft. The watermark is a reminder, not copy protection.</p>
            </div>
          </Watermark>
        )
    }
  }
}

export function mountRemixSmallDisplay(container: HTMLElement, kind: SmallDisplayDemoKind): () => void {
  const root = createRoot(container)
  root.render(<RemixSmallDisplayApp kind={kind} />)
  root.flush()
  return () => root.dispose()
}
