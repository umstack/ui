import { Button, ProductTour } from '@umstack/react'
import { useState } from 'react'
import type { Scene } from '../scene'

const steps = [
  { target: '#start', title: 'Create a course', content: 'A draft stays private until you publish it.' },
  { target: '#filter', title: 'Narrow the list', content: 'Filters work together with the search.' },
]

function Example() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button id="start" onClick={() => setOpen(true)}>Show me around</Button>
      <Button id="filter" variant="bordered">Filter</Button>
      <ProductTour steps={steps} open={open} onOpenChange={setOpen} disableAnimation />
    </>
  )
}

// The second step shows Back, and Done in place of Next.
export default {
  viewport: { width: 480, height: 280 },
  steps: [{ click: '#start' }, { click: '[data-tour-action="next"]' }],
  react: () => <Example />,
  web: `
    <um-button id="start" onclick="document.querySelector('um-product-tour').start()">Show me around</um-button>
    <um-button id="filter" variant="bordered">Filter</um-button>
    <um-product-tour steps='${JSON.stringify(steps)}' disable-animation></um-product-tour>`,
} satisfies Scene
