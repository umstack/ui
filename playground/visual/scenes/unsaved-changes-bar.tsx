import { UnsavedChangesBar } from '@umstack/react'
import type { Scene } from '../scene'

export default {
  viewport: { width: 520, height: 140 },
  react: () => (
    <UnsavedChangesBar
      dirty
      placement="inline"
      message="You have unsaved changes"
      saveLabel="Save changes"
      discardLabel="Discard"
      disableAnimation
    />
  ),
  web: `
    <um-unsaved-changes-bar
      dirty
      placement="inline"
      message="You have unsaved changes"
      save-label="Save changes"
      discard-label="Discard"
      disable-animation
    ></um-unsaved-changes-bar>`,
} satisfies Scene
