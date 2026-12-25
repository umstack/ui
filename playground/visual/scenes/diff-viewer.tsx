import { DiffViewer } from '@umstack/react'
import { col, Col, type Scene } from '../scene'

const oldText = [
  'Lectures start at 9:00 in room 214.',
  ...Array.from({ length: 9 }, (_, index) => `Unchanged rule ${index + 1}.`),
  'Late work is not accepted.',
].join('\n')
const newText = [
  'Lectures start at 9:30 in room 214.',
  ...Array.from({ length: 9 }, (_, index) => `Unchanged rule ${index + 1}.`),
  'Bring your student card.',
  'Ask questions on the forum.',
].join('\n')

// Line breaks in attributes survive as character references.
const attributes = `old-text="${oldText.replaceAll('\n', '&#10;')}" new-text="${newText.replaceAll('\n', '&#10;')}"`

export default {
  react: () => (
    <Col>
      <DiffViewer label="Side by side" view="split" oldText={oldText} newText={newText} />
      <DiffViewer label="One column" view="unified" oldText={oldText} newText={newText} />
      <DiffViewer label="Too long" view="split" maxLength={10} oldText={oldText} newText={newText} />
    </Col>
  ),
  web: col(
    `<um-diff-viewer label="Side by side" view="split" ${attributes}></um-diff-viewer>`,
    `<um-diff-viewer label="One column" view="unified" ${attributes}></um-diff-viewer>`,
    `<um-diff-viewer label="Too long" view="split" max-length="10" ${attributes}></um-diff-viewer>`,
  ),
} satisfies Scene
