// SvelteKit 3 configures adapters directly in vite.config.ts (svelte.config.js was removed in v3).
import adapter from '@sveltejs/adapter-auto'
import { sveltekit } from '@sveltejs/kit/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    sveltekit({
      adapter: adapter(),
    }),
  ],
})
