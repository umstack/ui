import { EditableText } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

export default {
  react: () => (
    <Pair>
      <EditableText label="Course name" defaultValue="Linear Algebra" description="Students see this name." required />
      <h3><EditableText aria-label="Title" defaultValue="Linear Algebra" /></h3>
      <EditableText label="Room" placeholder="Add a room" errorMessage="Choose a room." />
      <EditableText label="Disabled" defaultValue="Linear Algebra" disabled />
      <EditableText label="Read only" defaultValue="Linear Algebra" readOnly />
      <EditableText label="Open" defaultValue="Linear Algebra" />
    </Pair>
  ),
  web: pair(
    `<um-editable-text label="Course name" default-value="Linear Algebra" description="Students see this name." required></um-editable-text>`,
    `<h3><um-editable-text aria-label="Title" default-value="Linear Algebra"></um-editable-text></h3>`,
    `<um-editable-text label="Room" placeholder="Add a room" error-message="Choose a room."></um-editable-text>`,
    `<um-editable-text label="Disabled" default-value="Linear Algebra" disabled></um-editable-text>`,
    `<um-editable-text label="Read only" default-value="Linear Algebra" read-only></um-editable-text>`,
    `<um-editable-text label="Open" default-value="Linear Algebra"></um-editable-text>`,
  ),
  steps: [{ click: '[aria-label="Linear Algebra, edit Open"]' }],
} satisfies Scene
