import { Button, ConfirmPopover } from '@umstack/react'
import type { Scene } from '../scene'

export default {
  viewport: { width: 420, height: 220 },
  react: () => (
    <ConfirmPopover
      defaultOpen
      title="Delete course draft?"
      description="This draft cannot be recovered."
      confirmLabel="Delete"
      cancelLabel="Keep"
      disableAnimation
    >
      <Button color="danger">Delete draft</Button>
    </ConfirmPopover>
  ),
  web: `
    <um-confirm-popover
      open
      title="Delete course draft?"
      description="This draft cannot be recovered."
      confirm-label="Delete"
      cancel-label="Keep"
      disable-animation
    >
      <um-button color="danger">Delete draft</um-button>
    </um-confirm-popover>`,
} satisfies Scene
