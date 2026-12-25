import { Button, FeatureHint } from '@umstack/react'
import { useState } from 'react'
import type { Scene } from '../scene'

function Example() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button id="export" onClick={() => setOpen(true)}>Export</Button>
      <FeatureHint target="#export" title="New: export to Excel" content="Download the grades of the whole group in one file." open={open} onOpenChange={setOpen} disableAnimation />
    </>
  )
}

export default {
  viewport: { width: 480, height: 280 },
  steps: [{ click: '#export' }],
  react: () => <Example />,
  web: `
    <um-button id="export" onclick="document.querySelector('um-feature-hint').show()">Export</um-button>
    <um-feature-hint target="#export" heading="New: export to Excel" content="Download the grades of the whole group in one file." disable-animation></um-feature-hint>`,
} satisfies Scene
