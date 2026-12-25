import react from '@astrojs/react'
import { defineConfig } from 'astro/config'

export default defineConfig({
  integrations: [react()],
  vite: {
    // Components import their own .css files, which Node cannot load. Vite has to process the packages
    // for the server render too.
    resolve: { noExternal: [/^@umstack\//] },
  },
})
