// Nuxt 4 configuration using the built-in @umstack/vue/nuxt auto-import module.
export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  modules: ['@umstack/vue/nuxt'],
  umstack: {
    prefix: 'Um',
    css: true,
    composables: true,
  },
})
