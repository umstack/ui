import { LogViewer } from '@umstack/react'
import { col, Col, type Scene } from '../scene'

const text = [
  '09:14:02 [DEBUG] Matched /api/v2/courses',
  '09:14:03 [INFO] Session verified for olena.koval',
  '09:14:05 [WARN] Slow query exceeded 250ms',
  '09:14:08 [ERROR] SMTP delivery timeout',
].join('\n')
const textAttr = text.replaceAll('\n', '&#10;')

export default {
  react: () => (
    <Col>
      <LogViewer label="Server logs" text={text} />
    </Col>
  ),
  web: col(
    `<um-log-viewer label="Server logs" text="${textAttr}"></um-log-viewer>`,
  ),
} satisfies Scene
