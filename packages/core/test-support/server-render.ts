import { vi } from 'vitest'

/** Browser globals are missing on a server, so nothing may read them while it renders. */
export async function renderWithoutBrowser(render: () => string | Promise<string>): Promise<string> {
  try {
    for (const name of ['document', 'window', 'HTMLElement', 'Element', 'Node']) vi.stubGlobal(name, undefined)
    return await render()
  } finally {
    vi.unstubAllGlobals()
  }
}
