import { JsonViewer } from '@umstack/react'
import { col, Col, type Scene } from '../scene'

const data = {
  service: 'umstack',
  version: '0.1.0',
  campus: { city: 'Київ', faculties: ['Математика', 'Інформатика'], active: true },
  note: null,
}
const jsonAttr = JSON.stringify(data).replaceAll("'", '&#39;')

export default {
  react: () => (
    <Col>
      <JsonViewer label="API payload" value={data} defaultExpandDepth={2} />
      <JsonViewer label="Invalid JSON" source="{broken" />
    </Col>
  ),
  web: col(
    `<um-json-viewer label="API payload" default-expand-depth="2" source='${jsonAttr}'></um-json-viewer>`,
    `<um-json-viewer label="Invalid JSON" source="{broken"></um-json-viewer>`,
  ),
} satisfies Scene
