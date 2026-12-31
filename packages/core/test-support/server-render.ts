import { vi } from 'vitest'

/**
 * Browser globals are missing on a server, so nothing may read them while it renders. `hasDocument` is for Angular, whose
 * server package gives it a document.
 */
export async function renderOnServer(render: () => string | Promise<string>, hasDocument = false): Promise<string> {
  if (hasDocument) return render()
  try {
    for (const name of ['document', 'window', 'HTMLElement', 'Element', 'Node']) vi.stubGlobal(name, undefined)
    return await render()
  } finally {
    vi.unstubAllGlobals()
  }
}
