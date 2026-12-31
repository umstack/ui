import { ConsentField } from '@umstack/react'
import { Col, col, type Scene } from '../scene'

export default {
  react: () => (
    <Col>
      <ConsentField name="consent" version="2026-09-v1" text="I agree to the processing of my personal data for course enrollment." />
      <ConsentField name="disabledConsent" version="2026-09-v1" text="Consent disabled state." disabled />
    </Col>
  ),
  web: col(
    '<um-consent-field name="consent" version="2026-09-v1" text="I agree to the processing of my personal data for course enrollment."></um-consent-field>',
    '<um-consent-field name="disabledConsent" version="2026-09-v1" text="Consent disabled state." disabled></um-consent-field>',
  ),
} satisfies Scene
