import { createRoot, on } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import { CommandPalette } from '@umstack/remix/command-palette'
import { commands } from './catalog-example-data'

function CommandPaletteExample(handle: Handle) {
  let open = false
  let status = 'No command yet'
  const setOpen = (next: boolean) => {
    open = next
    void handle.update()
  }
  return () => (
    <div>
      <button type="button" class="showcase__trigger" aria-haspopup="dialog" mix={[on('click', () => setOpen(true))]}>Open Remix commands</button>
      <CommandPalette
        label="Remix course commands"
        items={commands}
        open={open}
        onOpenChange={setOpen}
        onAction={(_, item) => {
          status = `Ran: ${item.label}`
          void handle.update()
        }}
      />
      <output aria-live="polite">{status}</output>
    </div>
  )
}

export function mountRemixCommandPalette(container: HTMLElement): () => void {
  const root = createRoot(container)
  root.render(<CommandPaletteExample />)
  root.flush()
  return () => root.dispose()
}
