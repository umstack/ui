import { QrCode } from '@umstack/react'
import { Row, row, type Scene } from '../scene'

const url = 'https://umstack.dev/courses/linear-algebra-2026'

export default {
  react: () => (
    <Row>
      <QrCode value={url} level="M" size={160} caption="Course invite" showDownload />
      <QrCode value="Запрошення на курс" level="H" size={160} caption="Рівень H" />
      <QrCode value="" size={160} />
    </Row>
  ),
  web: row(
    `<um-qr-code value="${url}" level="M" size="160" caption="Course invite" show-download></um-qr-code>`,
    `<um-qr-code value="Запрошення на курс" level="H" size="160" caption="Рівень H"></um-qr-code>`,
    `<um-qr-code value="" size="160"></um-qr-code>`,
  ),
} satisfies Scene
