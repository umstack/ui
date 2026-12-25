import { createRoot, on } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import { FeatureHint, ProductTour } from '@umstack/remix/product-tour'
import { exportHint, tourSteps } from './catalog-example-data'

function TourExample(handle: Handle) {
  let open = false
  let status = 'Not seen yet'
  const setOpen = (next: boolean) => {
    open = next
    void handle.update()
  }
  const steps = tourSteps('remix')
  return () => (
    <div>
      <button type="button" class="showcase__trigger" mix={[on('click', () => setOpen(true))]}>Start the Remix tour</button>
      <input id="tour-remix-search" type="search" aria-label="Search Remix courses" />
      <button type="button" class="showcase__trigger" id="tour-remix-filter">Filter</button>
      <button type="button" class="showcase__trigger" id="tour-remix-create">New course</button>
      <ProductTour steps={steps} version="2026-12" open={open} onOpenChange={setOpen}
        onEnd={({ reason, version }) => {
          status = `Seen version ${version} (${reason})`
          void handle.update()
        }} />
      <output aria-live="polite">{status}</output>
    </div>
  )
}

function HintExample(handle: Handle) {
  let open = false
  const setOpen = (next: boolean) => {
    open = next
    void handle.update()
  }
  return () => (
    <div>
      <button type="button" class="showcase__trigger" id="hint-remix" mix={[on('click', () => setOpen(true))]}>Export from Remix</button>
      <FeatureHint {...exportHint} target="#hint-remix" open={open} onOpenChange={setOpen} />
    </div>
  )
}

export function mountRemixProductTour(container: HTMLElement, kind: 'product-tour' | 'feature-hint'): () => void {
  const root = createRoot(container)
  root.render(kind === 'product-tour' ? <TourExample /> : <HintExample />)
  root.flush()
  return () => root.dispose()
}
