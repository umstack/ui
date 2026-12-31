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
} from '@umstack/react'
import { col, Col, row, Row, type Scene } from '../scene'

const FIXED_NOW = '2026-12-25T12:00:00Z'
const FIVE_MIN_AGO = '2026-12-25T11:55:00Z'
const DEADLINE = '2026-12-25T15:24:18Z'

const reactions = [
  { id: 'like', emoji: '👍', label: 'Thumbs up', count: 14, reacted: true },
  { id: 'heart', emoji: '❤️', label: 'Heart', count: 6, reacted: false },
]

const settings = [
  { id: 'alerts', label: 'Email alerts', description: 'Daily summary', checkedValue: 'Daily', uncheckedValue: 'Off', checked: true },
  { id: 'plan', label: 'Plan', value: 'Faculty', kind: 'value' as const },
]

export default {
  react: () => (
    <Col>
      <Row>
        <RelativeTime value={FIVE_MIN_AGO} now={FIXED_NOW} locale="en" timeZone="UTC" />
        <Countdown target={DEADLINE} now={FIXED_NOW} variant="cards" locale="en" />
        <CountUp value={12840} locale="en-US" prefix="$" disableAnimation />
      </Row>
      <Meter label="Storage used" value={78} min={0} max={100} low={60} high={85} optimum={20} valueLabel="78 GB / 100 GB" disableAnimation />
      <Row>
        <StatusDot status="online" label="Online" disableAnimation />
        <StatusDot status="busy" label="Busy" />
        <StatusDot status="away" label="Away" />
        <StatusDot status="offline" label="Offline" />
      </Row>
      <ReactionBar defaultReactions={reactions} />
      <ResultPage status="success" variant="card" size="compact" title="Done" description="Grades published." />
      <ErrorPage code="404" variant="card" size="compact" referenceId="REQ-404" />
      <SettingsList title="Preferences" items={settings} disableAnimation />
      <Watermark text={['CONFIDENTIAL', 'umstack']} opacity={0.18}>
        <div style={{ padding: '1rem' }}>Watermarked content preview</div>
      </Watermark>
    </Col>
  ),
  web: col(
    row(
      `<um-relative-time value="${FIVE_MIN_AGO}" now="${FIXED_NOW}" locale="en" time-zone="UTC"></um-relative-time>`,
      `<um-countdown target="${DEADLINE}" now="${FIXED_NOW}" variant="cards" locale="en"></um-countdown>`,
      '<um-count-up value="12840" locale="en-US" prefix="$" disable-animation></um-count-up>',
    ),
    '<um-meter label="Storage used" value="78" min="0" max="100" low="60" high="85" optimum="20" value-label="78 GB / 100 GB" disable-animation></um-meter>',
    row(
      '<um-status-dot status="online" label="Online" disable-animation></um-status-dot>',
      '<um-status-dot status="busy" label="Busy"></um-status-dot>',
      '<um-status-dot status="away" label="Away"></um-status-dot>',
      '<um-status-dot status="offline" label="Offline"></um-status-dot>',
    ),
    `<um-reaction-bar default-reactions='${JSON.stringify(reactions)}'></um-reaction-bar>`,
    '<um-result-page status="success" variant="card" size="compact" title="Done" description="Grades published."></um-result-page>',
    '<um-error-page code="404" variant="card" size="compact" reference-id="REQ-404"></um-error-page>',
    `<um-settings-list title="Preferences" items='${JSON.stringify(settings)}' disable-animation></um-settings-list>`,
    '<um-watermark text="CONFIDENTIAL" opacity="0.18"><div style="padding:1rem">Watermarked content preview</div></um-watermark>',
  ),
} satisfies Scene
