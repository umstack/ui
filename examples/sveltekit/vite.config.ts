// SvelteKit 3 configures adapters directly in vite.config.ts (svelte.config.js was removed in v3).
// This example starts with `node build`. Use the adapter of your host instead.
import adapter from '@sveltejs/adapter-node'
import { sveltekit } from '@sveltejs/kit/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    sveltekit({
      adapter: adapter(),
    }),
  ],
})
